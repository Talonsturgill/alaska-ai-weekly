"""Upload the finished Dispatch mp4 -> one-click DIRECT-download URL (last stdout line = URL).

Token-safe: bytes go over the network/git from the container, NEVER through the model as base64.

Order of preference (so delivery is PERMANENT by default with ZERO setup):
  1) rclone remote (PERMANENT) when RCLONE_CONFIG_B64 / RCLONE_CONFIG is set (Drive / S3 / R2 ...).
  2) GITHUB media branch (PERMANENT, default, no credentials): git-push the file to the
     `dispatch-media` branch of this repo -> a permanent raw.githubusercontent.com download URL.
     Keep each file < 100 MB (GitHub's hard push limit) — encode the hosted cut accordingly.
  3) NO-AUTH temporary host (tmpfiles.org, ~1h) — last resort if the git push fails.

Prints `HOST=permanent|temporary` to stderr and self-verifies the URL is an OPENABLE media link
(200 + correct extension + full content-length, not just any 200) before printing it. A --name
without an extension is auto-corrected to the source file's extension, so a hosted link can never
be an extensionless octet-stream blob that won't open.

Usage:
  python scripts/upload_video.py --file out/dispatch/dispatch.mp4 --name dispatch-2026-06-27.mp4
  # --name may omit the extension; it is appended from --file automatically.
  python scripts/upload_video.py --file out/dispatch/poster.png
  # no --name: hosted as dispatch-<run id>-poster.png, the run id read from out/dispatch/.run_stamp.json
  python scripts/upload_video.py --self-test

NO PLAIN NAMES (machine pass 2026-10-26, queue: upload_video.py defaults to a plain name that
overwrites). The runbook's rule is that media names are `dispatch-<date>-<basename>`, so a re-upload
overwrites the SAME run's path and a URL never changes. Without --name this script hosted the bare
basename, so `poster.png` or `dispatch_master.mp4` from one run would overwrite another run's file at
the same raw URL, and any older email or feed entry pointing there would show the new film.
The default is now the runbook's name, from the run stamp, and with no stamp and no --name it
refuses rather than guess.
"""
import argparse, base64, contextlib, fcntl, os, subprocess, sys, tempfile, time, re, json, shutil

def sh(cmd, **kw): return subprocess.run(cmd, capture_output=True, text=True, **kw)
def have_rclone(): return sh(["which", "rclone"]).returncode == 0
def rclone_configured(): return bool(os.environ.get("RCLONE_CONFIG_B64") or os.environ.get("RCLONE_CONFIG"))

def ensure_config():
    b64 = os.environ.get("RCLONE_CONFIG_B64")
    if b64:
        path = os.path.join(tempfile.gettempdir(), "rclone_dispatch.conf")
        open(path, "wb").write(base64.b64decode(b64)); os.environ["RCLONE_CONFIG"] = path
    return os.environ.get("RCLONE_CONFIG")

def to_direct(url):
    m = re.search(r"/d/([A-Za-z0-9_-]+)", url) or re.search(r"[?&]id=([A-Za-z0-9_-]+)", url)
    if "drive.google.com" in url and m:
        return f"https://drive.google.com/uc?export=download&id={m.group(1)}"
    return url

def via_rclone(file, name):
    ensure_config()
    remote = os.environ.get("DISPATCH_REMOTE", "dispatch:"); dest = f"{remote}{name}"
    up = sh(["rclone", "copyto", file, dest, "--no-traverse"])
    if up.returncode != 0: raise RuntimeError("rclone upload failed: " + up.stderr[-400:])
    pub = os.environ.get("DISPATCH_PUBLIC_BASE")
    if pub: return f"{pub.rstrip('/')}/{name}"
    ln = sh(["rclone", "link", dest])
    if ln.returncode != 0: raise RuntimeError("rclone link failed: " + ln.stderr[-400:])
    return to_direct(ln.stdout.strip())

def media_email():
    """The owner's commit email, from git config. Never an assistant/Anthropic address."""
    e = sh(["git", "config", "user.email"]).stdout.strip()
    if not e or "anthropic.com" in e.lower():
        raise RuntimeError(
            "upload_video: git config user.email is unset or is an Anthropic address "
            f"({e!r}). CLAUDE.md forbids authoring this repo's commits as Claude/Anthropic. "
            "Set it to the owner's address before uploading media.")
    return e


def hosted_sibling(file):
    """The encoder's host-sized twin of `file` (<stem>_hosted<ext>), or None.

    2026-11-13: the 9:16 master encoded to 106.8 MB and this script refused it, correctly, but
    the refusal said only "encode smaller", while encode_deliverables.sh had ALREADY written a
    full-resolution dispatch_master_hosted.mp4 under the host limit. The run lost a cycle finding
    it. The refusal still stands; it now names the file to upload instead."""
    stem, ext = os.path.splitext(file)
    if stem.endswith("_hosted"):
        return None
    twin = f"{stem}_hosted{ext}"
    return twin if os.path.exists(twin) else None


# ONE MEDIA-BRANCH UPLOAD AT A TIME (machine pass 2027-01-01, queue upload-media-branch-parallel-race).
# On 12-31 five upload_video.py calls ran in parallel and four failed with "git fetch media branch
# failed: fatal: shallow file has changed since we read it": each call runs a --depth=1 fetch in
# the SAME clone, git rewrites .git/shallow under the others, and even the fetch that wins leaves
# the rest to lose the push as a non-fast-forward. An exclusive flock on a file in the clone's git
# dir serialises the fetch, commit and push, so parallel calls queue and each one lands.
MEDIA_LOCK_WAIT = 900   # seconds; a hosted cut of about 90 MB pushes in well under a minute


@contextlib.contextmanager
def media_lock(root, timeout=MEDIA_LOCK_WAIT):
    gdir = sh(["git", "-C", root, "rev-parse", "--git-common-dir"]).stdout.strip() or ".git"
    if not os.path.isabs(gdir):
        gdir = os.path.join(root, gdir)
    path = os.path.join(gdir, "dispatch-media-upload.lock")
    fd = os.open(path, os.O_RDWR | os.O_CREAT, 0o644)
    try:
        deadline = time.monotonic() + timeout
        while True:
            try:
                fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
                break
            except BlockingIOError:
                if time.monotonic() >= deadline:
                    raise RuntimeError(f"another upload held {path} for {timeout:.0f}s")
                time.sleep(0.25)
        yield path
    finally:
        os.close(fd)   # closing the descriptor releases the lock


def via_github(file, name):
    """git-push the file to the dispatch-media branch; return its permanent raw URL."""
    root = sh(["git", "rev-parse", "--show-toplevel"]).stdout.strip()
    if not root: raise RuntimeError("not inside a git repo")
    with media_lock(root):
        return _via_github(file, name)


def _via_github(file, name):
    if os.path.getsize(file) > 99 * 1024 * 1024:
        twin = hosted_sibling(file)
        hint = (f" The encoder's host-sized cut is {twin}; upload that (named dispatch-<date>-dispatch_master_hosted.mp4, as shipped runs name it)."
                if twin else "")
        raise RuntimeError("file >99MB exceeds GitHub's push limit; encode smaller or use rclone." + hint)
    root = sh(["git", "rev-parse", "--show-toplevel"]).stdout.strip()
    if not root: raise RuntimeError("not inside a git repo")
    origin = sh(["git", "-C", root, "remote", "get-url", "origin"]).stdout.strip()
    m = re.search(r"[:/]([^/]+)/([^/]+?)(?:\.git)?$", origin)
    if not m: raise RuntimeError("cannot parse owner/repo from origin: " + origin)
    owner, repo = m.group(1), m.group(2)
    branch = os.environ.get("DISPATCH_MEDIA_BRANCH", "dispatch-media")
    wt = tempfile.mkdtemp(prefix="media_wt_")
    try:
        # Some production clones intentionally fetch only `main`. A bare
        # `git fetch origin dispatch-media` then updates FETCH_HEAD but does not create
        # `origin/dispatch-media`; the old code concluded the branch did not exist,
        # created an orphan, transferred the whole video, and lost a non-fast-forward
        # race at the final push. Fetch into the remote-tracking ref explicitly so the
        # worktree always starts from the actual media-branch tip.
        # Remote existence comes from the remote itself. A tracking ref may be absent in
        # a main-only clone, while a stale LOCAL `dispatch-media` branch may still exist;
        # neither is authoritative about what GitHub currently has.
        exists = sh(["git", "-C", root, "ls-remote", "--exit-code", "--heads",
                     "origin", branch]).returncode == 0
        if exists:
            # DEPTH 1 (2026-11-11): the media branch carries every run's videos, and a full
            # fetch pulled tens of GB, filled the container disk and killed the upload.
            # A fast-forward push only needs the tip commit.
            # NO BLOBS (2026-11-16): even depth 1 pulls the tip TREE's blobs, which is every
            # video ever uploaded; five attempts left 21 GB of half-written packs and filled the
            # disk allowance. The commit we build needs only the tip's trees, so fetch them
            # without blobs (a partial fetch, origin marked as the promisor) and push only the
            # one new blob.
            sh(["git", "-C", root, "config", "extensions.partialClone", "origin"])
            sh(["git", "-C", root, "config", "remote.origin.promisor", "true"])
            fetched = sh(["git", "-C", root, "fetch", "--depth=1", "--filter=blob:none", "origin",
                          f"+refs/heads/{branch}:refs/remotes/origin/{branch}"])
            if fetched.returncode != 0:
                raise RuntimeError("git fetch media branch failed: " +
                                   (fetched.stderr or fetched.stdout)[-300:])
        if exists:
            # PLUMBING, NO CHECKOUT (2026-11-11). The media branch's tree holds every video ever
            # uploaded (tens of GB). `git worktree add` checked all of it out into /tmp and filled
            # the container disk. Build the new commit straight from the tip's tree instead:
            # nothing is materialised, and only the one new blob is pushed.
            tip = sh(["git", "-C", root, "rev-parse", f"refs/remotes/origin/{branch}"]).stdout.strip()
            idx = os.path.join(wt, "media_index")
            env = dict(os.environ, GIT_INDEX_FILE=idx)
            def g(*args, **kw):
                return subprocess.run(["git", "-C", root, *args], capture_output=True, text=True, env=env, **kw)
            if g("read-tree", tip).returncode != 0:
                raise RuntimeError("git read-tree failed")
            blob = sh(["git", "-C", root, "hash-object", "-w", file]).stdout.strip()
            if not blob: raise RuntimeError("git hash-object failed")
            if g("update-index", "--add", "--cacheinfo", f"100644,{blob},media/{name}").returncode != 0:
                raise RuntimeError("git update-index failed")
            tree = g("write-tree", "--missing-ok").stdout.strip()
            cenv = dict(os.environ, GIT_AUTHOR_NAME="Alaska.Ai routine", GIT_AUTHOR_EMAIL=media_email(),
                        GIT_COMMITTER_NAME="Alaska.Ai routine", GIT_COMMITTER_EMAIL=media_email())
            ct = subprocess.run(["git", "-C", root, "commit-tree", tree, "-p", tip, "-m", f"dispatch media: {name}"],
                                capture_output=True, text=True, env=cenv)
            commit = ct.stdout.strip()
            if ct.returncode != 0 or not commit:
                raise RuntimeError("git commit-tree failed: " + (ct.stderr or "")[-300:])
            p = sh(["git", "-C", root, "push", "origin", f"{commit}:refs/heads/{branch}"])
            if p.returncode != 0: raise RuntimeError("git push failed: " + p.stderr[-300:])
            return f"https://raw.githubusercontent.com/{owner}/{repo}/{branch}/media/{name}"
        add_cmd = ["git", "-C", root, "worktree", "add", "--force", "--detach", wt]
        if exists:
            add_cmd.append(f"origin/{branch}")
        added = sh(add_cmd)
        if added.returncode != 0:
            raise RuntimeError("git worktree add failed: " + (added.stderr or added.stdout)[-300:])
        if not exists:
            orphan = sh(["git", "-C", wt, "checkout", "--orphan",
                         f"media-upload-{os.getpid()}"])
            if orphan.returncode != 0:
                raise RuntimeError("git orphan checkout failed: " + (orphan.stderr or orphan.stdout)[-300:])
            sh(["git", "-C", wt, "rm", "-rf", "."])
        os.makedirs(os.path.join(wt, "media"), exist_ok=True)
        shutil.copyfile(file, os.path.join(wt, "media", name))
        sh(["git", "-C", wt, "add", "media/" + name])
        # THE OWNER'S IDENTITY, NOT THE ASSISTANT'S. CLAUDE.md is explicit and permanent:
        # never set a commit author or committer to Claude or any Anthropic identity, in any
        # commit in this repo. This line had noreply@anthropic.com hardcoded, so every media
        # commit on dispatch-media has been authored by an Anthropic address. Read from git
        # config rather than hardcoding again, so the identity lives in one place.
        c = sh(["git", "-C", wt, "-c", f"user.email={media_email()}", "-c", "user.name=Alaska.Ai routine",
                "commit", "-m", f"dispatch media: {name}"])
        if c.returncode != 0 and "nothing to commit" not in (c.stdout + c.stderr):
            raise RuntimeError("git commit failed: " + (c.stderr or c.stdout)[-300:])
        # Push the commit we just made, not a possibly stale local branch of the same
        # name. The media worktree is deliberately detached when the remote branch
        # exists, which prevents cross-worktree branch collisions in long-lived clones.
        p = sh(["git", "-C", wt, "push", "origin", f"HEAD:refs/heads/{branch}"])
        if p.returncode != 0: raise RuntimeError("git push failed: " + p.stderr[-300:])
        return f"https://raw.githubusercontent.com/{owner}/{repo}/{branch}/media/{name}"
    finally:
        sh(["git", "-C", root, "worktree", "remove", "--force", wt])

def via_tmpfiles(file):
    r = sh(["curl", "-sS", "--max-time", "300", "-F", f"file=@{file}", "https://tmpfiles.org/api/v1/upload"])
    if r.returncode != 0: raise RuntimeError("tmpfiles curl failed: " + (r.stderr or "")[-300:])
    try: u = json.loads(r.stdout)["data"]["url"]
    except Exception: raise RuntimeError("tmpfiles parse failed: " + (r.stdout or "")[:200])
    return u.replace("tmpfiles.org/", "tmpfiles.org/dl/")

def ensure_ext(name, file):
    """Force the hosted name to carry the SOURCE file's real extension. Without an extension,
    raw.githubusercontent serves the file as application/octet-stream with nosniff, so a browser
    downloads an extensionless blob that won't open in any player (the 2026-07-21 bug: a --name
    without '.mp4' shipped a dead link). If --name already ends with the right extension, keep it;
    otherwise append it (never silently host an extensionless or wrong-extension media file)."""
    ext = os.path.splitext(file)[1]  # e.g. ".mp4" / ".png"
    if ext and not name.lower().endswith(ext.lower()):
        name = name + ext
    return name

def verify(url, file):
    """A link is only 'good' if it will actually OPEN as the media file, which HTTP 200 alone does
    not prove. Check three things off the response headers: (1) 200, (2) the URL path ends with the
    source file's extension (so it downloads/plays as .mp4/.png, not an extensionless blob), and
    (3) the served Content-Length equals the local file size (the whole file is really there, and it
    is not a small HTML error page). Returns (ok, detail)."""
    ext = os.path.splitext(file)[1].lower()
    if ext and not url.lower().split("?")[0].endswith(ext):
        return False, f"URL does not end with '{ext}' (would download as an unopenable file): {url}"
    r = sh(["curl", "-sSLI", "--max-time", "180", url])
    if r.returncode != 0:
        return False, "HEAD request failed: " + (r.stderr or "")[-200:]
    head = r.stdout
    codes = re.findall(r"HTTP/\d(?:\.\d)?\s+(\d{3})", head)
    if not codes or codes[-1] != "200":
        return False, f"HTTP status {codes[-1] if codes else '?'} (expected 200)"
    if re.search(r"(?im)^content-type:\s*text/html", head):
        return False, "served as text/html (looks like an error page, not the media file)"
    m = re.search(r"(?im)^content-length:\s*(\d+)", head)
    if m:
        remote, local = int(m.group(1)), os.path.getsize(file)
        if remote != local:
            return False, f"content-length {remote} != local file size {local} (truncated/wrong upload)"
    return True, "ok"

STAMP = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "out", "dispatch", ".run_stamp.json")


def default_name(file, stamp=STAMP):
    """`dispatch-<run id>-<basename>`, the runbook's deterministic media name. A basename that
    already starts with `dispatch-<run id>-` is kept as it is. Raises RuntimeError when the run is
    not stamped, because the only alternative is a plain name that overwrites another run's file."""
    base = os.path.basename(file)
    try:
        rid = json.load(open(stamp)).get("run_id")
    except (OSError, ValueError):
        rid = None
    if not rid or not isinstance(rid, str):
        raise RuntimeError(f"upload_video: no --name and no run id in {os.path.normpath(stamp)}; a plain "
                           f"name ({base!r}) would overwrite another run's media. Pass --name "
                           "dispatch-<date>-<basename> or stamp the run (scripts/run_guard.py init).")
    prefix = f"dispatch-{rid}-"
    return base if base.startswith(prefix) else prefix + base


def _self_test():
    with tempfile.TemporaryDirectory() as tmp:
        stamp = os.path.join(tmp, ".run_stamp.json")
        json.dump({"run_id": "2026-10-26"}, open(stamp, "w"))
        assert default_name("out/dispatch/poster.png", stamp) == "dispatch-2026-10-26-poster.png"
        assert default_name("out/dispatch/dispatch_master.mp4", stamp) == "dispatch-2026-10-26-dispatch_master.mp4"
        assert default_name("x/dispatch-2026-10-26-poster.png", stamp) == "dispatch-2026-10-26-poster.png"
        try:
            default_name("out/dispatch/poster.png", os.path.join(tmp, "missing.json"))
            raise AssertionError("an unstamped run without --name must refuse, not host a plain name")
        except RuntimeError:
            pass
        assert ensure_ext(default_name("a/b.mp4", stamp), "a/b.mp4") == "dispatch-2026-10-26-b.mp4"
        master = os.path.join(tmp, "dispatch_master.mp4")
        assert hosted_sibling(master) is None
        open(os.path.join(tmp, "dispatch_master_hosted.mp4"), "w").close()
        assert hosted_sibling(master) == os.path.join(tmp, "dispatch_master_hosted.mp4")
        assert hosted_sibling(os.path.join(tmp, "dispatch_master_hosted.mp4")) is None
        # The media lock (2027-01-01): a second holder waits, times out with the lock named, and
        # gets the lock once the first lets go, in another process as the parallel uploads were.
        repo = os.path.join(tmp, "repo")
        os.makedirs(repo)
        sh(["git", "init", "-q", repo])
        with media_lock(repo) as held:
            assert held.endswith(os.path.join(".git", "dispatch-media-upload.lock")), held
            t0 = time.monotonic()
            try:
                with media_lock(repo, timeout=0.5):
                    raise AssertionError("a second media_lock was granted while the first was held")
            except RuntimeError as exc:
                assert "dispatch-media-upload.lock" in str(exc) and time.monotonic() - t0 >= 0.45, exc
            child = subprocess.run([sys.executable, "-c",
                                    "import sys; sys.path.insert(0, sys.argv[1]); import upload_video as u\n"
                                    "try:\n    u.media_lock(sys.argv[2], timeout=0.5).__enter__(); print('GOT')\n"
                                    "except RuntimeError: print('WAITED')",
                                    os.path.dirname(os.path.abspath(__file__)), repo],
                                   capture_output=True, text=True)
            assert child.stdout.strip() == "WAITED", (child.stdout, child.stderr)
        with media_lock(repo, timeout=0.5):
            pass
    print("upload_video self-test: PASS (default name carries the run id; unstamped refuses; an oversize refusal names the hosted cut; "
          "parallel media-branch uploads queue on one lock)")
    return 0


def main():
    if sys.argv[1:2] == ["--self-test"]:
        sys.exit(_self_test())
    ap = argparse.ArgumentParser()
    ap.add_argument("--file", required=True)
    ap.add_argument("--name", default=None,
                    help="hosted name; default dispatch-<run id>-<basename> from out/dispatch/.run_stamp.json")
    ap.add_argument("--no-github", action="store_true", help="skip the GitHub media-branch host")
    a = ap.parse_args()
    try:
        name = ensure_ext(a.name or default_name(a.file), a.file)
    except RuntimeError as exc:
        print(f"ERROR: {exc}", file=sys.stderr); sys.exit(2)
    url = None; kind = None; errs = []
    if rclone_configured() and have_rclone():
        try: url, kind = via_rclone(a.file, name), "permanent"
        except Exception as e: errs.append("rclone: " + str(e))
    if not url and not a.no_github:
        try: url, kind = via_github(a.file, name), "permanent"
        except Exception as e: errs.append("github: " + str(e))
    if not url:
        try: url, kind = via_tmpfiles(a.file), "temporary"
        except Exception as e: errs.append("tmpfiles: " + str(e))
    if not url:
        print("ERROR: all upload hosts failed:\n  " + "\n  ".join(errs), file=sys.stderr); sys.exit(1)
    if errs: print("(fell through: " + "; ".join(errs) + ")", file=sys.stderr)
    ok, detail = verify(url, a.file)
    print(f"HOST={kind} VERIFIED={'ok' if ok else 'FAILED'} ({detail})", file=sys.stderr)
    if not ok:
        print(f"WARNING: link is not a valid, openable media URL - do NOT put it in the draft. {detail}",
              file=sys.stderr); sys.exit(3)
    print(url)   # LAST line = the URL the routine captures

if __name__ == "__main__":
    main()
