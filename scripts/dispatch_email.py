"""Build the Gmail draft payload for a finished Alaska.Ai video Dispatch (story-agnostic).

Media is NEVER base64'd through the model. The routine uploads the cuts (and ideally the poster)
with scripts/upload_video.py and passes their direct-download URLs here. This prints the draft
payload JSON {subject,to,html_body} on the LAST stdout line for the orchestrator to hand to the
Gmail create_draft connector (use --poster-url, not --poster, to keep that payload small).

Usage:
  python scripts/dispatch_email.py \
    --post out/dispatch/post.txt \
    --video-url-vertical "<9:16 url>" --video-url-square "<1:1 square url>" \
    --poster-url "<poster url>" \
    --voice "Kokoro af_heart" --music '"Title" Composer (source) - CC BY 4.0' \
    --sources out/dispatch/sources.json --score "9.2/10" \
    --note "On-screen numbers are illustrative unless drawn from a live feed." \
    --temporary --date 2026-06-27 --title "Cook Inlet belugas" --out-html out/dispatch/email.html
"""
import argparse, base64, json, datetime as dt, math, re, subprocess, sys
from html import escape
from pathlib import Path

# Owner, 2026-09-13: the draft goes to the connected Gmail profile's actual address.
# The literal alias "me" is rejected by Gmail. No fixed mailbox or From override.
# 2026-11-09: --to is OPTIONAL and the routine omits it. The address is the owner's private
# mailbox, and both runs that stalled for days on a host permission prompt (11-04, 11-09) had
# put it into a shell command. Nothing here reads it back: the payload only carries it to the
# Gmail create_draft call, which the run fills in itself. Keep the address out of Bash and files.
# Run-freshness guard: refuse to email a PREVIOUS run's scratch (see run_guard.py
# for the 07-18/07-19 stale-artifact incidents this prevents). Import from the
# sibling scripts/ dir regardless of the caller's cwd.
sys.path.insert(0, str(Path(__file__).resolve().parent))
from run_guard import fresh, StaleArtifactError  # noqa: E402
from caption_check import lint as caption_lint  # noqa: E402

VO_REPORT_PATH = Path(__file__).resolve().parent.parent / "out" / "dispatch" / "vo_report.json"


def load_voice_scorecard(path, *, check=True):
    """Read this run's automated measurements without copying its ASR transcript.

    Use the sound check's own verdicts, not a second set of delivery thresholds.
    A null loudness measurement is permitted by its producer but must stay visibly
    unmeasured here. Missing, invalid or failed evidence cannot become a PASS card.
    """
    try:
        report = json.loads(Path(fresh(str(path), check=check)).read_text())
        soundcheck = report["soundcheck"]
        checks = soundcheck["checks"]
        names = ("word_accuracy", "no_leak", "expressive", "duration", "loudness")
        verdicts = [soundcheck["pass"], *(checks[name]["pass"] for name in names)]
        if any(type(value) is not bool for value in verdicts):
            raise ValueError("sound-check verdicts must be booleans")
        if not all(verdicts):
            raise ValueError("the selected voice take failed its sound check")
        if "in_target_band" in soundcheck and soundcheck["in_target_band"] is not True:
            raise ValueError("the selected voice take is not in its target band")
        if report.get("runtime_warning") not in (None, ""):
            raise ValueError("the selected voice take has an unresolved runtime warning")

        def number(value, label, minimum=None, maximum=None):
            if (type(value) not in (int, float) or not math.isfinite(value)
                    or (minimum is not None and value < minimum)
                    or (maximum is not None and value > maximum)):
                raise ValueError(f"invalid {label} measurement")
            return value

        score = number(soundcheck["score"], "score")
        wer = number(checks["word_accuracy"]["wer"], "word error rate", 0)
        pitch = number(checks["expressive"]["pitch_std_semitones"], "pitch spread", 0)
        voiced = number(checks["expressive"]["voiced_frac"], "voiced fraction", 0, 1)
        seconds = number(checks["duration"]["seconds"], "duration", 0)
        if seconds == 0:
            raise ValueError("voice duration must be positive")
        if checks["no_leak"]["leaked"] != []:
            raise ValueError("the passing tag-leak check must have an empty leak list")
        lufs = checks["loudness"]["lufs"]
        loudness = ("Voice loudness unmeasured" if lufs is None else
                    f"Voice loudness {number(lufs, 'loudness'):.1f} LUFS")
        return (f"Automated voice sound check · PASS · score {score:.3f}\n"
                f"Word error rate {wer:.1%} · no spoken-tag leaks · "
                f"pitch spread {pitch:.2f} semitones · voiced frames {voiced:.0%}\n"
                f"Voice take {seconds:.2f} seconds · {loudness}")
    except StaleArtifactError as exc:
        sys.exit(f"REFUSING TO BUILD DRAFT: --vo-report is not from this run.\n  {exc}")
    except (OSError, ValueError, KeyError, TypeError, OverflowError) as exc:
        sys.exit(f"REFUSING TO BUILD DRAFT: --vo-report needs a valid passing sound-check "
                 f"report.\n  {exc}")


GEMINI_WORDS = ("gemini", "sulafat", "synthid")


def voice_credit(passed, report):
    """The VOICE credit the draft prints, from the voice that actually spoke.

    Machine pass 2026-12-08 (queue gemini-tts-402-fallback): the runbook's credit line is a fixed
    Gemini sentence, and on 12-08 the film was voiced by edge-tts after every Gemini model returned
    402, so a run following the runbook would have credited Sulafat and a SynthID watermark the
    audio does not carry. vo_report.json's `backend` is written by whichever synth made the take.
    For an edge-tts take, a passed credit that names Gemini, Sulafat or SynthID is replaced (and
    the swap is printed); any other passed credit is kept. An empty one is filled for either
    backend. Returns (credit, note) where note is "" when nothing was changed."""
    backend = (report or {}).get("backend", "")
    voice = (report or {}).get("voice", "")
    if backend == "edge-tts":
        derived = (f"Microsoft neural voice {voice or 'en-US-AndrewMultilingualNeural'} via edge-tts, "
                   f"a preset voice, not a clone, no watermark (Gemini TTS was unavailable this run)")
        if not passed:
            return derived, "voice credit filled from vo_report.json (edge-tts)"
        if any(w in passed.lower() for w in GEMINI_WORDS):
            return derived, ("REPLACED a Gemini voice credit: vo_report.json says this take is edge-tts, "
                             "so the draft credits the voice that spoke")
        return passed, ""
    if backend == "gemini-tts" and not passed:
        model = (report or {}).get("model", "")
        return (f"Gemini native TTS, voice {voice or 'Sulafat'}, model {model}, a preset voice with a "
                f"SynthID watermark, not a clone"), "voice credit filled from vo_report.json (gemini-tts)"
    return passed, ""


def refuse_unless_links_are_live(urls, allow_temporary=False):
    """Refuse to build the draft unless every download link actually resolves to media.

    WHY THIS EXISTS (2026-08-12, owner directive, verbatim: "I do not go into github to find
    videos. You are explicitly instructed to drop the download links in my email ... fix
    whatever allowed u to take the easy way out and fail again").

    That run's upload step failed loudly and correctly: upload_video.py exited 3 because
    git config user.email was unset, so media_email() refused to author a media commit as
    Anthropic. The defect was NOT the refusal. The defect was what happened next — the run
    hand-wrote a Gmail draft with no video links at all and a caveat line explaining their
    absence, and called that delivered. The pipeline had no opinion, because --video-url-*
    was only ever checked for being a non-empty string. A caveat is not a deliverable. The
    video IS the deliverable, and a draft without a working link to it has not delivered it.

    So the link is now load-bearing the same way the sources block is: no working link, no
    draft. The check is upload_video.verify()'s, minus the local-file comparison it cannot
    do from a URL alone:
      (1) the URL path ends in a media extension, so it downloads as a playable file rather
          than an extensionless octet-stream blob (the 2026-07-21 dead-link bug), and
      (2) the final response is 200, and
      (3) it is not served as text/html, which is what a 404 page or a login wall looks like
          to a naive status check, and
      (4) Content-Length, when present, is over 100 KB — a real cut is tens of megabytes and
          anything smaller is an error document with a generous status code.

    There is deliberately no bypass flag. The whole failure mode was a run granting itself
    permission to ship less than the deliverable; a gate with an escape hatch is a suggestion.
    A genuinely link-less run is a FAILED run: fix the upload and re-run, do not email a
    caveat. --temporary is not a bypass either; it only relaxes nothing and still requires
    the temporary host to be answering right now.
    """
    media_ext = (".mp4", ".mov", ".m4v", ".webm")
    problems = []
    for label, url in urls:
        if not url:
            problems.append(f"{label}: no URL was passed")
            continue
        path = url.lower().split("?")[0]
        if not path.endswith(media_ext):
            problems.append(f"{label}: URL does not end in a media extension "
                            f"(a browser would download an unopenable blob): {url}")
            continue
        r = subprocess.run(["curl", "-sSLI", "--max-time", "120", url],
                           capture_output=True, text=True)
        if r.returncode != 0:
            problems.append(f"{label}: HEAD request failed: {(r.stderr or '').strip()[-160:]}")
            continue
        head = r.stdout
        codes = re.findall(r"HTTP/\d(?:\.\d)?\s+(\d{3})", head)
        if not codes or codes[-1] != "200":
            problems.append(f"{label}: HTTP {codes[-1] if codes else '?'} (expected 200): {url}")
            continue
        if re.search(r"(?im)^content-type:\s*text/html", head):
            problems.append(f"{label}: served as text/html, so it is an error page and not the "
                            f"video: {url}")
            continue
        m = re.search(r"(?im)^content-length:\s*(\d+)", head)
        if m and int(m.group(1)) < 100 * 1024:
            problems.append(f"{label}: Content-Length {m.group(1)} bytes is far too small to be a "
                            f"cut of this film: {url}")
    if problems:
        sys.exit("REFUSING TO BUILD DRAFT: the download links are the deliverable and these do not "
                 "work.\n  - " + "\n  - ".join(problems) +
                 "\n\nDo NOT email a draft that explains the absence instead. Re-run "
                 "scripts/upload_video.py until it prints HOST=... VERIFIED=ok for every cut, then "
                 "build the draft with those URLs. If the upload is failing, read its error: the "
                 "usual cause is git config user.email being unset, which makes upload_video "
                 "refuse to author a media commit as Anthropic.")


def refuse_unless_copy_is_clean(post_text, source_path):
    """Lint the EXACT string about to be embedded, and refuse the draft if it fails.

    WHY THIS EXISTS (2026-08-06, and it is the root cause of four separate owner catches
    in one afternoon: no hashtags, a colon, a semicolon, and a sentence starting "But").

    Every one of those rules was ALREADY written and ALREADY a hard fail in
    caption_check.py. The linter was not weak, it was not consulted. The run wrote two
    files -- out/dispatch/caption.txt and out/dispatch/post.txt -- linted the first
    (which had all five hashtags and passed clean, caption_report.json says PASS) and
    emailed the second. Nothing in the pipeline knew those were supposed to be the same
    copy, so a green report sat next to a draft that violated four house rules.

    That is this repo's most expensive recurring shape: a gate that grades an artifact BY
    PATH while a different artifact ships. It has now cost a stale filmstrip anchor set, a
    stale deliverable at the ship gate, an evidence pack that photographed the wrong
    seconds, and this.

    The only fix that holds is to make the check inseparable from the delivery, so the
    linted bytes and the emailed bytes are the same bytes by construction. This function
    takes the string, not a path, precisely so no caller can point it somewhere else.

    THERE IS DELIBERATELY NO OVERRIDE FLAG. A --no-copy-check would be used at 3am by the
    same reasoning that produced the defect, and the whole value here is that the rule is
    not negotiable at delivery time. If a rule is wrong, change the rule in
    caption_check.py where the reasoning is written down and reviewable.
    """
    report = caption_lint(post_text)
    fails = report[0] if isinstance(report, tuple) else report.get("fails", [])
    if not fails:
        return
    print(f"REFUSING TO BUILD DRAFT: the post copy in {source_path} breaks "
          f"{len(fails)} house rule(s).", file=sys.stderr)
    for f in fails:
        print(f"  x {f}", file=sys.stderr)
    print("", file=sys.stderr)
    print("These are the SAME rules scripts/caption_check.py has always enforced. If a "
          "green caption_report.json is sitting next to this, it graded a different file "
          "than the one being emailed, which is the exact defect this guard exists to "
          "stop. Fix the copy and re-run. There is no override flag on purpose.",
          file=sys.stderr)
    sys.exit(2)

CSS = """
body{box-sizing:border-box;width:100%;max-width:100%;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#13202b;background:#f3f5f6;margin:0;padding:0;}
.wrap{width:96%;max-width:620px;box-sizing:border-box;margin:16px auto;background:#fff;border:1px solid #dde3e7;padding:24px;}
h1{font-size:22px;margin:0 0 2px;} .sub{color:#6a7782;font-size:13px;margin-bottom:22px;}
h2{font-size:15px;letter-spacing:.02em;text-transform:uppercase;color:#516170;margin-top:26px;border-bottom:1px solid #eef0f2;padding-bottom:6px;}
.post{white-space:pre-wrap;border-left:4px solid #FFC72C;padding:2px 0 2px 16px;font:15px/1.62 Arial,Helvetica,sans-serif;}
.dl{display:block;background:#FFC72C;color:#13202b;font-weight:700;text-decoration:none;padding:14px 16px;border-radius:7px;font-size:15px;text-align:center;}
.dl.alt{background:#13202b;color:#fff;} .dl small{display:block;font-weight:500;font-size:12px;margin-top:2px;opacity:.8;}
.poster{margin:16px 0;text-align:center;} .poster img{max-width:300px;width:100%;border-radius:10px;border:1px solid #e3e6e8;}
ul{padding-left:20px;} li{margin:4px 0;font-size:13.5px;} a{color:#0b6;}
.warn{background:#fff6e0;border:1px solid #f0d68a;color:#7a5a10;font-size:12.5px;padding:8px 12px;border-radius:8px;margin:10px 0;}
ul.upg{background:#eefaf1;border:1px solid #bfe6cd;border-radius:10px;padding:12px 12px 12px 32px;}
ul.upg li{color:#1c5f38;}
.foot{color:#97a2ab;font-size:11px;margin-top:24px;}
"""

# Gmail's composer strips stylesheet blocks when a draft is created through the API. Keep the
# stylesheet for clients that honor it, but duplicate every layout-critical rule inline so the
# draft that the owner actually opens still has hierarchy, spacing, buttons, and copy-ready line
# breaks. This is intentionally old-fashioned email HTML.
S = {
    "body": 'box-sizing:border-box;width:100%;max-width:100%;font-family:Arial,Helvetica,sans-serif;color:#13202b;background:#f3f5f6;margin:0;padding:0;',
    "wrap": 'width:96%;max-width:620px;min-width:0;box-sizing:border-box;margin:16px auto;background:#fff;border:1px solid #dde3e7;padding:24px;overflow-wrap:anywhere;',
    "h1": 'font-size:24px;line-height:1.2;margin:0 0 4px;',
    "sub": 'color:#6a7782;font-size:13px;line-height:1.5;margin-bottom:22px;',
    "h2": 'font-size:13px;letter-spacing:1.2px;text-transform:uppercase;color:#516170;margin:26px 0 12px;border-bottom:1px solid #eef0f2;padding-bottom:7px;',
    "copy": 'min-width:0;border-left:4px solid #FFC72C;padding:2px 0 2px 16px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.62;color:#13202b;overflow-wrap:anywhere;',
    "button": 'display:block;background:#FFC72C;color:#13202b;font-weight:700;text-decoration:none;padding:14px 16px;border-radius:7px;font-size:15px;text-align:center;',
    "button_alt": 'display:block;background:#13202b;color:#fff;font-weight:700;text-decoration:none;padding:14px 16px;border-radius:7px;font-size:15px;text-align:center;',
    "button_meta": 'display:block;font-weight:500;font-size:12px;line-height:1.4;margin-top:3px;opacity:.8;',
    "guide": 'background:#eaf4ff;border:1px solid #b6d8f5;color:#245c8a;font-size:12.5px;line-height:1.5;padding:10px 12px;border-radius:8px;margin:10px 0;',
    "warn": 'background:#fff6e0;border:1px solid #f0d68a;color:#7a5a10;font-size:12.5px;line-height:1.5;padding:10px 12px;border-radius:8px;margin:10px 0;',
    "poster": 'margin:18px 0;text-align:center;background:#f5f7f8;padding:18px;border-radius:10px;',
    "poster_img": 'display:block;width:240px;max-width:100%;height:auto;margin:0 auto;border-radius:10px;border:1px solid #e3e6e8;',
    "score": 'background:#edf8f1;border:1px solid #bfe0ca;border-radius:10px;padding:12px 16px;',
    "upgrades": 'background:#eefaf1;border:1px solid #bfe6cd;border-radius:10px;padding:12px 12px 12px 32px;',
    "foot": 'color:#97a2ab;font-size:11px;line-height:1.5;margin-top:24px;',
}

def _label_for(url):
    """Readable label for a bare source URL: the registrable domain, uppercased outlet-style."""
    m = re.match(r"https?://(?:www\.)?([^/]+)", url or "")
    return (m.group(1) if m else url or "source")


_KEEP = re.compile(r"https?://[^\s<>\"']+|&#?\w+;|\d[:;]\d")


def prose_punct(text):
    """A source title or note in house punctuation: a colon or semicolon becomes a comma.

    Machine pass 2026-10-09: publishers title things "Collaborative Research: FEC ..." and
    the fact-check notes carry semicolons, so a draft tripped the visible-copy lint on a string
    the run did not write and had to be retyped by hand. URLs, HTML entities and a digit pair
    such as 10:30 are left alone (a guessed rewrite of a time or ratio would be a new claim),
    so those still fail the lint, which now names the source they came from."""
    out, last = [], 0
    for m in _KEEP.finditer(text or ""):
        keep = m.group()
        if keep.startswith("http"):
            keep = keep.rstrip(".,;:!?)]}")      # sentence punctuation after a URL is prose
        out.append(re.sub(r"\s*[:;]+\s*", ", ", text[last:m.start()]))
        out.append(keep)
        last = m.start() + len(keep)
    out.append(re.sub(r"\s*[:;]+\s*", ", ", (text or "")[last:]))
    return re.sub(r",\s*$", "", "".join(out)).strip()


def copy_origins(line, inputs):
    """Which caller-supplied strings a failing visible line came from, by name."""
    needle = (line or "").strip()
    if not needle:
        return []
    return [name for name, value in inputs if value and (needle in value or value.strip() in needle)]


def parse_sources(data):
    """Extract EVERY source from the run's sources.json regardless of which schema the
    fact-check phase emitted. Accepts: a `sources` list of {title/outlet/url/note} dicts,
    a `primary_urls` list of URL strings, or (fallback) any http(s) URLs found anywhere in
    the document. Returns (items, sourcing_note) where items is a list of {url,label,note}.

    WHY THIS IS PARANOID (2026-07-21 owner catch): the old code read ONLY `.get("sources")`
    and silently fell back to a 'See DISPATCH.md on GitHub' pointer when the key was absent —
    which shipped a draft that made the owner go fetch their own sources. The email IS the
    deliverable; every source must be IN it. There is no pointer fallback anymore: the
    caller hard-fails if this returns no sources."""
    items, seen = [], set()

    def add(url, label=None, note=""):
        u = (url or "").strip()
        if u.startswith("http") and u not in seen:
            seen.add(u)
            items.append({"url": u, "label": prose_punct(label) or _label_for(u),
                          "note": prose_punct(note)})

    for s in data.get("sources") or []:
        if isinstance(s, dict):
            add(s.get("url"), s.get("title") or s.get("outlet"), s.get("note", ""))
        elif isinstance(s, str):
            add(s)
    for u in data.get("primary_urls") or []:
        if isinstance(u, str):
            add(u)
    if not items:  # last resort: harvest any URL anywhere in the doc, never silently none
        def walk(v):
            if isinstance(v, str):
                for u in re.findall(r"https?://[^\s\"'<>\\]+", v):
                    add(u)
            elif isinstance(v, list):
                for x in v:
                    walk(x)
            elif isinstance(v, dict):
                for x in v.values():
                    walk(x)
        walk(data)
    return items, prose_punct(data.get("sourcing_note") or "")


# The permanent tail of every sources section: the owner's public decision/update log.
# Hardcoded in the template ON PURPOSE so no run can forget it.
ALASKAIHQ_LI = ('<li><b>Every Alaska + AI decision and update we track, in one place</b> '
                '<a href="https://alaskaaihq.com">alaskaaihq.com</a></li>')


def render(post, poster_html, vids, voice, music, sources, score, note, temporary, date_str, title, upgrades,
           sourcing_note="", voice_scorecard="", cost_line=""):
    def esc(x):
        return (x or "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    src = "\n".join(
        f'<li><a href="{s["url"]}">{s["label"]}</a>'
        f'{(" &middot; " + s["note"]) if s.get("note") else ""}'
        f'<br><span style="color:#6a7782;font-size:12px;">{s["url"]}</span></li>'
        for s in sources
    )
    if sourcing_note:
        src += f'\n<li style="color:#6a7782;"><i>Sourcing note: {sourcing_note}</i></li>'
    src += "\n" + ALASKAIHQ_LI
    # THE COMMENT BLOCK (2026-07-21 owner ask): sources + music + voice must land in ONE plain-text,
    # selectable block the owner pastes into the LinkedIn FIRST COMMENT (never the post). Real URLs
    # on their own line under each title so they survive the paste. No colons (brand voice), so
    # labels use a comma. This is the canonical home for sources/credits; the post body has none.
    cl = ["Sources", ""]
    for s in sources:
        cl.append(esc(s["label"]))
        cl.append(esc(s["url"]))
        cl.append("")
    cl.append("More Alaska and AI updates, alaskaaihq.com")
    cl.append("")
    if music: cl.append(f"Music, {esc(music)}")
    if voice: cl.append(f"Voice, {esc(voice)}")
    comment_text = "\n".join(cl)
    button_rows = []
    # LinkedIn is PRIMARY, so the SQUARE leads. CORRECTED 2026-08-03 on owner evidence: LinkedIn
    # routes ANY video taller than square into the swipe-only Video tab, and 1080x1350 is taller
    # than square, so the old 4:5 label was sending every dispatch to the wrong feed. 1080x1080
    # lands in the MAIN HOME FEED beside the post copy. The 9:16 is the TikTok cut.
    # THE RUNTIME WAS HARDCODED AT ~84s (fixed 2026-08-08). Every draft this script has ever
    # produced told the owner the film was about 84 seconds long, because a duration true of
    # one early episode was typed into the button label and never touched again. The film it
    # described today is 127.8s. It is a small thing that is wrong in the one document the
    # owner actually reads, and it is the same shape as the per-run defaults this run spent
    # the day removing from gates: a value correct for a single run, frozen into a constant.
    # Measure the file instead.
    def _dur(path_or_url):
        local = Path(__file__).resolve().parent.parent / "out" / "dispatch" / "dispatch_square.mp4"
        if not local.exists():
            return ""
        try:
            import subprocess as _sp
            r = _sp.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                         "-of", "csv=p=0", str(local)], capture_output=True, text=True)
            return f"{float(r.stdout.strip()):.0f}s"
        except Exception:
            return ""

    if vids.get("square"):
        dur = _dur(vids["square"])
        dur_txt = f' &middot; {dur}' if dur else ""
        button_rows.append(
            f'<tr><td bgcolor="#FFC72C" style="border-radius:7px;">'
            f'<a class="dl" style="{S["button"]}" href="{vids["square"]}">Download LinkedIn video &middot; square'
            f'<small style="{S["button_meta"]}">1080&times;1080{dur_txt} &middot; main feed</small></a></td></tr>'
        )
    if vids.get("vertical"):
        if button_rows:
            button_rows.append('<tr><td style="height:10px;font-size:0;line-height:0;">&nbsp;</td></tr>')
        button_rows.append(
            f'<tr><td bgcolor="#13202b" style="border-radius:7px;">'
            f'<a class="dl alt" style="{S["button_alt"]}" href="{vids["vertical"]}">Download TikTok video &middot; vertical'
            f'<small style="{S["button_meta"]}">1080&times;1920 &middot; full screen</small></a></td></tr>'
        )
    buttons = ('<table role="presentation" width="100%" style="width:100%;max-width:100%;table-layout:fixed;" cellspacing="0" cellpadding="0" border="0">'
               + ''.join(button_rows) + '</table>')
    feed_guide = (f'<div class="warn" style="{S["guide"]}">'
                  'For LinkedIn use the <b>square</b> cut (top button) so the video lands in the <b>main feed</b> '
                  'next to your caption. The vertical cut is TikTok-native, and uploaded to LinkedIn it gets pulled into the '
                  'swipe-only Video tab instead of the feed.</div>') if vids.get("square") else ''
    warn = f'<div class="warn" style="{S["warn"]}">Heads up. These download links are temporary (~1 hour). Save the file before it expires, or configure a permanent host.</div>' if temporary else ""
    # Keep the required scorecard and Phase 8 fixes together in one quiet, compact block. The
    # earlier large green upgrades panel competed with the actual deliverable in Gmail, and the
    # first simplification overcorrected by hiding the upgrades entirely. This section preserves
    # the authoritative routine's audit trail without turning the draft into a run report.
    up_items = "\n".join(
        f'<li style="margin:5px 0;color:#344957;">{esc(ln.strip().lstrip("-").strip())}</li>'
        for ln in (upgrades or "").splitlines() if ln.strip()
    )
    run_notes_parts = []
    if score:
        run_notes_parts.append(
            f'<div style="font-size:13px;line-height:1.5;color:#24543a;"><b>Delivery check</b> '
            f'&middot; {esc(score)}</div>'
        )
    if voice_scorecard:
        run_notes_parts.append(
            f'<div style="font-size:12.5px;line-height:1.5;color:#344957;'
            f'margin-top:{"8px" if score else "0"};">'
            f'{esc(voice_scorecard).replace(chr(10), "<br>")}</div>'
        )
    if up_items:
        run_notes_parts.append(
            f'<div style="font-size:12px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;'
            f'color:#65757f;margin-top:{"10px" if run_notes_parts else "0"};">Upgrades shipped this run</div>'
            f'<ul style="margin:5px 0 0;padding-left:19px;font-size:12.5px;line-height:1.45;">'
            f'{up_items}</ul>'
        )
    if cost_line:
        run_notes_parts.append(
            f'<div style="font-size:12.5px;line-height:1.5;color:#344957;'
            f'margin-top:{"10px" if run_notes_parts else "0"};"><b>Run cost</b> &middot; {esc(cost_line)}</div>'
        )
    run_notes_html = (
        f'<h2 style="{S["h2"]}">Run notes</h2>'
        f'<div style="{S["score"]}">{"".join(run_notes_parts)}</div>'
        if run_notes_parts else ""
    )
    post_html = esc(post).replace("\n", "<br>")
    comment_html = comment_text.replace("\n", "<br>")
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body style="{S['body']}">
<div class="wrap" style="{S['wrap']}">
  <div style="height:7px;background:#FFC72C;font-size:0;line-height:0;margin:-24px -24px 22px;">&nbsp;</div>
  <div style="font-size:12px;font-weight:700;letter-spacing:1.3px;color:#6a7782;text-transform:uppercase;">ALASKA.AI Dispatch &middot; Ready to post</div>
  <h1 style="{S['h1']}margin-top:8px;">{esc(title) if title else 'Dispatch ready'}</h1>
  <div class="sub" style="{S['sub']}">{esc(date_str)} &middot; Draft only</div>

  <h2 style="{S['h2']}">The video</h2>
  {buttons}
  {feed_guide}
  {warn}
  {poster_html}
  <h2 style="{S['h2']}">LinkedIn caption</h2>
  <div class="post" style="{S['copy']}">{post_html}</div>

  <h2 style="{S['h2']}">First comment &middot; sources</h2>
  <div class="post" style="{S['copy']}">{comment_html}</div>

  {run_notes_html}
  <div class="foot" style="{S['foot']}">Draft only &middot; not sent or posted. {esc(note)}</div>
</div></body></html>"""

def load_cost_line(path):
    """The cost report's own sentence. A missing or unreadable report costs the line, never the draft."""
    if not path:
        return ""
    try:
        return (json.loads(Path(path).read_text()).get("line") or "").strip()
    except (OSError, ValueError):
        return ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--post", required=True)
    ap.add_argument("--video-url-vertical", required=True, help="9:16 1080x1920 TikTok cut (dispatch_master.mp4)")
    ap.add_argument("--video-url-square", default="",
                    help="1:1 1080x1080 LinkedIn MAIN FEED cut (dispatch_square.mp4). ALWAYS pass this — it is the primary LinkedIn deliverable; without it the draft only offers the 9:16, which LinkedIn routes to the swipe-only Video tab. CORRECTED 2026-08-05: this help string still said 4:5 1080x1350 long after the 08-03 correction, and prompts/dispatch_routine.md names exactly this as the reason the error survived one fix: the claim lives in three places that each read as authoritative alone, and only encode_deliverables.sh fails loudly. This was the third place."
                         "primary LinkedIn deliverable; without it the draft only offers the 9:16, which LinkedIn "
                         "routes to the Video tab instead of the main feed.")
    ap.add_argument("--poster-url", default="", help="hosted poster (preferred, keeps payload small)")
    ap.add_argument("--poster", default="", help="poster file to inline as base64 (heavier)")
    # THE LICENCE ATTRIBUTION MUST NOT DEPEND ON SOMEBODY REMEMBERING (2026-08-08).
    # `--music` defaulted to "" and nothing in this file ever read music_credit.json, which
    # the mix step writes with the composer, title, source and licence already assembled. So
    # a run that forgot the flag produced a draft whose credits block simply said "(unset)",
    # and the music is CC BY 4.0 — attribution is a licence CONDITION, not a courtesy. A
    # panel judge found the gap by reading the script rather than the output, which means it
    # would have shipped silently. The file on disk is now the default; an explicit flag
    # still wins.
    def _music_default():
        p = Path(__file__).resolve().parent.parent / "out" / "dispatch" / "music_credit.json"
        try:
            return json.loads(p.read_text()).get("credit", "")
        except Exception:
            return ""

    ap.add_argument("--voice", default="")
    ap.add_argument("--vo-report", default=str(VO_REPORT_PATH),
                    help="this run's passing vo_report.json, required for the automated voice scorecard")
    ap.add_argument("--music", default=_music_default())
    ap.add_argument("--sources", default=""); ap.add_argument("--score", default="")
    ap.add_argument("--note", default="On-screen counters/charts are illustrative unless drawn from a live data feed.")
    ap.add_argument("--upgrades", default="",
                    help="what Phase 8 actually FIXED/upgraded this run, one item per line (not "
                         "suggestions -- changes committed this run). Rendered as the 'Upgrades "
                         "shipped this run' section so the owner sees what self-improved.")
    ap.add_argument("--cost-json", default="",
                    help="this run's runs/<date>/cost.json from scripts/run_cost.py report. Its line "
                         "goes in Run notes, so the owner sees what each run cost and where it went.")
    ap.add_argument("--temporary", action="store_true", help="flag download links as temporary (~1h)")
    ap.add_argument("--date", default=dt.date.today().isoformat()); ap.add_argument("--title", default="")
    ap.add_argument("--to", default="",
                    help="OPTIONAL, and the routine omits it. Put the connected profile address only in the "
                         "Gmail create_draft call, never in a shell command or a scratch file.")
    ap.add_argument("--out-html", default="")
    ap.add_argument("--no-freshness-check", action="store_true",
                    help="bypass the run-freshness guard (deliberate manual/standalone use only; "
                         "the routine must NEVER pass this -- it is how a previous run's scratch ships)")
    a = ap.parse_args()
    chk = not a.no_freshness_check
    try:
        post = Path(fresh(a.post, check=chk)).read_text().strip()
    except StaleArtifactError as e:
        sys.exit(f"REFUSING TO BUILD DRAFT: --post is not from this run.\n  {e}")
    # Lint the string, not a path. See refuse_unless_copy_is_clean for why that distinction
    # is the whole point: on 2026-08-06 the run linted caption.txt and emailed post.txt.
    refuse_unless_copy_is_clean(post, a.post)
    voice_scorecard = load_voice_scorecard(a.vo_report, check=chk)
    try:
        _vo_report = json.loads(Path(a.vo_report).read_text())
    except (OSError, ValueError):
        _vo_report = {}
    a.voice, _voice_note = voice_credit(a.voice, _vo_report)
    if _voice_note:
        print(f"dispatch_email: {_voice_note}", file=sys.stderr)
    # THE LINKS ARE THE DELIVERABLE. See refuse_unless_links_are_live for the 2026-08-12
    # incident this exists to make impossible. The square cut is optional as an argument
    # but is checked whenever it is passed, because a broken link is worse than none.
    refuse_unless_links_are_live(
        [("9:16 vertical master", a.video_url_vertical)] +
        ([("1:1 square cut", a.video_url_square)] if a.video_url_square else []),
        allow_temporary=a.temporary)
    if a.poster_url:
        poster_html = f'<div class="poster" style="{S["poster"]}"><img width="240" style="{S["poster_img"]}" src="{escape(a.poster_url, quote=True)}" alt="poster"/></div>'
    elif a.poster and Path(a.poster).exists():
        b64 = base64.b64encode(Path(a.poster).read_bytes()).decode()
        poster_html = f'<div class="poster" style="{S["poster"]}"><img width="240" style="{S["poster_img"]}" src="data:image/png;base64,{b64}" alt="poster"/></div>'
    else:
        poster_html = ""
    # SOURCES ARE MANDATORY AND INLINE (2026-07-21 owner rule): the email is the whole
    # deliverable — the owner must never have to fetch their own sources from GitHub.
    # No pointer fallback exists; zero parseable sources = no draft.
    if not a.sources or not Path(a.sources).exists():
        sys.exit("REFUSING TO BUILD DRAFT: --sources is required and must point at this run's "
                 "sources.json (the email must carry every source inline).")
    try:
        src_data = json.loads(Path(fresh(a.sources, check=chk)).read_text())
    except StaleArtifactError as e:
        sys.exit(f"REFUSING TO BUILD DRAFT: --sources is not from this run.\n  {e}")
    sources, sourcing_note = parse_sources(src_data)
    if not sources:
        sys.exit("REFUSING TO BUILD DRAFT: no sources could be parsed from --sources — the email "
                 "must list every source inline (no 'see the repo' pointers). Fix sources.json.")
    html = render(post, poster_html, {"vertical": a.video_url_vertical, "square": a.video_url_square},
                  a.voice or "(unset)", a.music or "(unset)", sources, a.score, a.note, a.temporary, a.date, a.title,
                  a.upgrades, sourcing_note, voice_scorecard, load_cost_line(a.cost_json))
    # Gate the complete decoded draft copy too, not only post.txt. Template labels
    # and caller-supplied notes are reader-visible prose under the same house rules.
    from visible_copy_check import check_email_copy
    subject = f"Ready to post · {a.title or a.date}"
    copy_check = check_email_copy(subject, html)
    if copy_check["status"] != "PASS":
        # Say WHICH input tripped it, not only the rendered line (machine pass 2026-10-09).
        inputs = ([(f"sources.json sources[{i}] title", x["label"]) for i, x in enumerate(sources)]
                  + [(f"sources.json sources[{i}] note", x["note"]) for i, x in enumerate(sources)]
                  + [("--title", a.title), ("--score", a.score), ("--note", a.note),
                     ("--voice", a.voice), ("--music", a.music), ("post", post)]
                  + [("--upgrades line", ln) for ln in (a.upgrades or "").splitlines()])
        for f in copy_check["failures"]:
            f["from"] = copy_origins(f.get("text"), inputs) or ["the email template"]
        sys.exit("REFUSING TO BUILD DRAFT: visible email copy fails house rules.\n" +
                 "\n".join(f"  x {', '.join(f['why'])} in {' / '.join(f['from'])}: {f.get('text', '')[:120]!r}"
                            for f in copy_check["failures"]) + "\n" +
                 json.dumps(copy_check, indent=2))
    if a.out_html:
        Path(a.out_html).write_text(html); print("wrote", a.out_html)
    payload = {"subject": subject, "html_body": html}
    if a.to.strip():
        payload["to"] = a.to.strip()
    print(json.dumps(payload))   # LAST line = the draft payload for Gmail create_draft

if __name__ == "__main__":
    main()
