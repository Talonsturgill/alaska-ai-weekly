#!/usr/bin/env python3
"""A NEW faced lib asset is registered with a beat rig and with its text the right way round.

WHY THIS EXISTS (machine pass 2026-12-09, queue faced-asset-lint-at-registration). lib/arcticcargo.tsx
registered RoboMule and ShowBot on 12-06 with a face and no way to act on a beat, and with text inside
the facing flip; the run found both after the fact, one gate at a time (mirror_text_check at preflight,
figure_rig_check on the episode). By then the asset was in a scene and the fix cost renders. The time
to catch it is when the asset is written into ASSET_MANIFEST.md, which is when asset_index.py runs.

So asset_index.py (write and --check) calls lint(), which FAILS when an asset the manifest marks
NET-NEW on or after CUTOFF is a FACED lib export (its props declare `emotion`, inline or through a
props interface) and
  * its props declare neither `cues` nor `act` (the beat rig, lib/objectact.ts or the forest
    family's cues), or
  * its file has a <text> under an odd number of facing mirrors (mirror_text_check.analyze).
Faced assets registered before CUTOFF are listed as a NOTE and never fail; they are rigged by
figure_rig_check where an episode draws them.

    python3 scripts/faced_asset_lint.py            # exit 0 clean, 1 a new faced asset unrigged
    python3 scripts/faced_asset_lint.py --self-test
"""
import glob
import os
import re
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
LIB = os.path.join(REPO, "video-engine", "src", "lib")
MANIFEST = os.path.join(LIB, "ASSET_MANIFEST.md")
CUTOFF = "2026-12-09"
REMEDY = ("give it `cues?: number[]` (and `toward`) or `act?: {cues, toward}` and drive its lean, lift, "
          "scale, eyes and lid from lib/objectact.ts objectAct, as lib/safemark.tsx and lib/legalpad.tsx do")

FC_INLINE = re.compile(r"^export const (\w+)\s*:\s*React\.FC<\{(.*?)\}>\s*=", re.M | re.S)
FC_NAMED = re.compile(r"^export const (\w+)\s*:\s*React\.FC<(\w+)>\s*=", re.M)


def _interface_body(src, name):
    m = re.search(r"(?:interface\s+%s\s*(?:extends[^{]*)?|type\s+%s\s*=\s*)\{" % (name, name), src)
    if not m:
        return ""
    i, depth = m.end() - 1, 0
    for j in range(i, len(src)):
        if src[j] == "{":
            depth += 1
        elif src[j] == "}":
            depth -= 1
            if depth == 0:
                return src[i + 1:j]
    return ""


def exports_with_props(src):
    """{export name: props source} for every React.FC export, inline props or a named interface."""
    out = {m.group(1): m.group(2) for m in FC_INLINE.finditer(src)}
    for m in FC_NAMED.finditer(src):
        out.setdefault(m.group(1), _interface_body(src, m.group(2)))
    return out


def faced_exports(src):
    """{name: has_rig} for the file's exports whose props declare `emotion`."""
    return {n: bool(re.search(r"\b(cues|act)\??\s*:", p))
            for n, p in exports_with_props(src).items() if re.search(r"\bemotion\??\s*:", p)}


def registered_new(manifest_text, cutoff=CUTOFF):
    """Names the manifest marks NET-NEW on or after `cutoff` (every backticked name on that line)."""
    names = set()
    for line in manifest_text.splitlines():
        m = re.search(r"NET-NEW (\d{4}-\d{2}-\d{2})", line)
        if not m or m.group(1) < cutoff or not line.lstrip().startswith("- "):
            continue
        head = re.split(r"\s+—\s+|\s+\(|\s+NET-NEW", line.lstrip()[2:], maxsplit=1)[0]
        # "- `Character` outfit `overwhite` — NET-NEW" registers an outfit, not a new asset
        if re.sub(r"`[^`]*`|,|\band\b|\s", "", head):
            continue
        names.update(re.findall(r"`([A-Z]\w*)`", head))
    return names


def lint(lib_dir=LIB, manifest=MANIFEST, cutoff=CUTOFF, quiet=False):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from mirror_text_check import analyze
    new = registered_new(open(manifest).read(), cutoff) if os.path.exists(manifest) else set()
    fails, legacy = [], []
    for path in sorted(glob.glob(os.path.join(lib_dir, "*.tsx"))):
        src = open(path).read()
        rel = os.path.relpath(path, REPO)
        faced = faced_exports(src)
        new_here = [n for n in faced if n in new]
        for n, rigged in sorted(faced.items()):
            if n in new and not rigged:
                fails.append(f"{rel}: {n} is a NEW faced asset with no `cues` or `act` prop. {REMEDY}")
            elif n not in new and not rigged:
                legacy.append(n)
        if new_here:
            for line, snip in analyze(src):
                fails.append(f"{rel}:{line}: <text> under a facing mirror in a file that registers "
                             f"{', '.join(sorted(new_here))}: {snip}")
    if not quiet:
        for f in fails:
            print("  FAIL  " + f)
        if legacy:
            print(f"  NOTE  {len(legacy)} faced lib asset(s) registered before {cutoff} take no cues; "
                  f"figure_rig_check rigs them where an episode draws them")
        print(("FAIL" if fails else "PASS") + f" [faced_asset_lint] {len(new)} asset(s) registered since {cutoff}")
    return fails


def _self_test():
    import tempfile
    ok_lib = ("export interface PadProps {\n  f: number; emotion?: string;\n  cues?: number[];\n}\n"
              "export const Pad: React.FC<PadProps> = ({f}) => <g><text>A</text></g>;\n")
    bare = "export const Bot: React.FC<{f: number; emotion?: string; facing?: number}> = ({f, facing = 1}) => (\n" \
           "  <g transform={`scale(${facing} 1)`}><text>HI</text></g>);\n"
    old = "export const Elk: React.FC<{f: number; emotion?: string}> = () => null;\n"
    plain = "export const Rock: React.FC<{f: number}> = () => null;\n"
    man = ("- `Pad` (lib/pad.tsx) NET-NEW 2026-12-09, a pad.\n"
           "- `Bot` — `bot.tsx` — NET-NEW 2026-12-10, a bot.\n"
           "- `Elk` (lib/elk.tsx) NET-NEW 2026-10-01, an elk.\n"
           "- `Rock` (lib/rock.tsx) NET-NEW 2026-12-10, a rock.\n"
           "- `Elk` outfit `parka` — NET-NEW 2026-12-10: a parka for the elk.\n")
    bad = []
    with tempfile.TemporaryDirectory() as d:
        for name, src in (("pad", ok_lib), ("bot", bare), ("elk", old), ("rock", plain)):
            open(os.path.join(d, name + ".tsx"), "w").write(src)
        mp = os.path.join(d, "M.md")
        open(mp, "w").write(man)
        got = lint(d, mp, "2026-12-09", quiet=True)
        if not any("Bot is a NEW faced asset" in g for g in got):
            bad.append("an unrigged new faced asset passed")
        if not any("bot.tsx:" in g and "facing mirror" in g for g in got):
            bad.append("mirrored text in a new faced asset's file passed")
        if any("Pad" in g or "Elk" in g or "Rock" in g for g in got):
            bad.append("a rigged, a legacy or a faceless asset failed: %s" % got)
        if faced_exports(ok_lib) != {"Pad": True}:
            bad.append("interface-typed props were not read: %s" % faced_exports(ok_lib))
        open(os.path.join(d, "bot.tsx"), "w").write(
            bare.replace("facing?: number}", "facing?: number; cues?: number[]}").replace("<text>HI</text>", ""))
        if lint(d, mp, "2026-12-09", quiet=True):
            bad.append("a fixed asset still failed")
    for b in bad:
        print("  " + b)
    print("faced_asset_lint self-test:", "FAIL" if bad else "PASS")
    return 1 if bad else 0


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if "--self-test" in argv:
        return _self_test()
    return 1 if lint() else 0


if __name__ == "__main__":
    sys.exit(main())
