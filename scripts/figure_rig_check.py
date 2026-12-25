#!/usr/bin/env python3
"""A held figure, and the hero, owe a lib idle rig before the render. SOURCE GATE.

WHY THIS EXISTS (machine pass 2026-11-09; queue: held-figure motion, repeat 4). Motion was the
lowest axis on 10 of 15 judge cards from 10-28 to 11-09, and on 11-09 every seat scored it 6.5 to
6.8: "held figures show no weight shift", "Person and Reels show only breath". The shared rig
(Character + humanIdle in lib/motion.tsx) has had a weight shift since August, but no film since
10-24 drew a Character. Each episode hand-rolls a flat `Person` in its own style, and Ep1106's and
Ep1109's both animate with `1 + 0.014 * Math.sin(f / 16)`, a breathing balloon, and their heroes
(Ep1109's Reels) with a sine bob. held_plan --gate (11-06) was satisfied by a HeldTravel light sweep
on a prop in the same shot, so the measure rose and the figures stayed statues.

So this reads the episode source and FAILS when
  * an episode-local component that takes a `skin` prop (a human figure, by the one prop every
    hand-rolled Person has carried) neither draws a lib rig inside its body (figureIdle(,
    <IdleFigure, humanIdle(, <Character) nor is wrapped in <IdleFigure> at every place it is drawn;
  * the hero component (the first word of art_direction.json casting.hero, when the episode
    defines a component of that name) does neither of those, nor a lib prop rig (propIdle(,
    <HeldProp, strike(, <StrikeProp).
  * (machine pass 2026-11-16) a FACED LIB CHARACTER (a lib export whose props declare `emotion`:
    VoteTree, Grove, Thermometer, Caribou, RingedSeal, SatelliteEye ...) or a hero imported from
    lib is drawn without a beat rig: neither inside an open <IdleFigure> nor carrying `cues=` (the
    forest family takes them) nor `idleGain={0}`. Until 11-16 this gate read only episode-local
    components, so a lib hero passed unread: Ep1116 drew its hero VoteTree, the Grove troupe and
    the Thermometer in HeldTravel light sweeps and nothing else, the gate printed "clean", and the
    panel named "S2 hero tree barely moves" and "S12 thermometer and back troupe little breath".
  * (machine pass 2026-11-18) a label is drawn INSIDE <FigureFinish>: a <text>, <tspan>, or a copy
    component (Lab, Plate, Label, Note, Type, or any name ending in Tag, Label or Plate), either
    written between <FigureFinish> and </FigureFinish> or drawn by an episode-local component used
    there. FigureFinish lights its children through an SVG filter whose region is the figure's own
    box plus a 20 percent pad, so a tag wider than the figure is CUT at that box and also picks up
    the rim and core shade. Ep1118 drew Parka's name tag inside it at cut 2; the tag read "OTHER
    COMMISSION" on screen, J1's and the editor's hard blocker, and text_fit and label_footprint
    both passed it because they measure the text, not the filter region it is painted through.
    Draw the tag after </FigureFinish>, as the shipped Parka does.
  * (machine pass 2026-12-23, held-figure-motion repeat 7) an ACT-AWARE lib character (a lib export whose
    body calls useFigureAct(: Dotty, Wedge) is drawn inside a plain-child <IdleFigure> that does not pass
    `act`. The plain child is skewed as one rigid sprite, so the character's arms, eyes and blink never
    act: Ep1218's Dotty (all three seats, "held" at 0 to 2 s and 36.9 to 41.8 s after an idle gain of
    1.8) and Ep1223's Wedge in S3 (j3, "doesn't blink, tilt or breathe"). Pass `act` on the IdleFigure,
    or use the render-prop child and drive the pose yourself; gain={0} is a decision and counts.
  * (machine pass 2026-12-23, panel-art-flat-props repeat 2) an episode-local HAND component (named Hand,
    Hands, *Hand, *Hands or Hand*, like PencilHand or HandStamp, and since 2026-12-24 the same for Thumb, like
    Ep1224's scene-local Thumb that every seat saw frozen in S7) draws no lib hand: neither <Hand from
    lib/hand.tsx, <MouseHand nor <CheckHand. Ep1223 drew its own fist blob with ellipse knuckles round a
    marker, every round-2 seat called it a mitten or paddle, and the queue blamed the lib Hand, which
    already has the sleeve, forearm, jointed fingers, thumb, knuckle shading and held-tool slot it asked
    for. Ep1205's PencilHand was the other one since the lib Hand landed (11-28). A clock or gauge hand
    opts out with the comment `hand-rig: not a human hand` in its body.
It NOTES (does not fail) a file that uses IdleFigure or figureIdle without passing any `cues`: the
weight shift still happens on humanIdle's schedule, but only cues put it inside the strip a judge
reads, which is built on the beat. `gain={0}` on a rig is an explicit decision and counts.

The remedy it prints is lib/figureidle.tsx (FigureLook and scripts/figure_look_check.py measure it:
the 11-09 Person 0.18 percent of the frame on its beat strips, the same drawing in IdleFigure 1.19).

    python3 scripts/figure_rig_check.py [EPISODE.tsx ...] [--art out/dispatch/art_direction.json]
    python3 scripts/figure_rig_check.py --self-test
Exit 0 clean, 1 a figure or the hero has no rig, 2 nothing to read.
"""
import argparse
import json
import os
import re
import sys

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
ART = os.path.join(REPO, "out", "dispatch", "art_direction.json")
FIGURE_RIGS = ("figureIdle(", "<IdleFigure", "humanIdle(", "<Character")
PROP_RIGS = ("propIdle(", "<HeldProp", "strike(", "<StrikeProp")
REMEDY = ("draw it through lib/figureidle.tsx: wrap each use in <IdleFigure f x footY h seed cues={[p.b(id), ...]}> "
          "(a function child gets the pose for head and arms), or call figureIdle() inside it; a striking "
          "prop takes <StrikeProp at>. gain={0} if the stillness is the point")


def components(src):
    """[(name, props_text, body)] for each top-level `const Name: React.FC<...> = ...` in the file."""
    starts = [m for m in re.finditer(r"^const (\w+)\s*:\s*React\.FC\b", src, re.M)]
    out = []
    for i, m in enumerate(starts):
        end = starts[i + 1].start() if i + 1 < len(starts) else len(src)
        body = src[m.start():end]
        arrow = body.find("=>")
        out.append((m.group(1), body[:arrow if arrow > 0 else 0], body))
    return out


def wrapped_everywhere(src, name, defn_body):
    """True when every `<Name` drawn outside its own definition sits inside an open <IdleFigure>."""
    rest = src.replace(defn_body, "")
    uses = [m.start() for m in re.finditer(r"<" + re.escape(name) + r"\b", rest)]
    if not uses:
        return False
    for u in uses:
        before = rest[:u]
        if before.rfind("<IdleFigure") <= before.rfind("</IdleFigure>"):
            return False
    return True


LIB_IMPORT = re.compile(r"import\s*\{([^}]*)\}\s*from\s*['\"](\./lib/[\w./-]+)['\"]")


def faced_lib_exports(lib_src):
    """Names of the lib file's exported components whose props declare `emotion` (it has a face).
    Props typed through a named interface count too (machine pass 2026-12-09: LegalPad's
    `React.FC<LegalPadProps>` was invisible here, so it was rigged only when it was the hero)."""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from faced_asset_lint import faced_exports
    return set(faced_exports(lib_src))


def lib_cast(src, ep_dir, hero=None, reader=None):
    """{local name: lib file} for every faced lib character (or the hero) the episode imports."""
    reader = reader or (lambda path: open(path).read())
    cast = {}
    for m in LIB_IMPORT.finditer(src):
        rel = m.group(2)
        path = os.path.normpath(os.path.join(ep_dir, rel + ("" if rel.endswith(".tsx") else ".tsx")))
        try:
            faced = faced_lib_exports(reader(path))
        except OSError:
            continue
        for item in m.group(1).split(","):
            parts = item.replace("type ", "").split(" as ")
            name = parts[0].strip()
            local = (parts[1] if len(parts) > 1 else parts[0]).strip()
            if name and (name in faced or (hero is not None and local == hero)):
                cast[local] = os.path.basename(path)
    return cast


def tag_text(src, start):
    """The JSX opening tag starting at `start` ("<Name ... >" or "/>"), braces respected."""
    depth, i = 0, start + 1
    while i < len(src):
        c = src[i]
        if c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
        elif c == ">" and depth == 0:
            return src[start:i + 1]
        i += 1
    return src[start:]


def unrigged_lib_draws(src, cast):
    """[(name, line)] for each draw of a faced lib character with no beat rig."""
    out = []
    for name in sorted(cast):
        for m in re.finditer(r"<" + re.escape(name) + r"\b", src):
            before = src[:m.start()]
            if before.rfind("<IdleFigure") > before.rfind("</IdleFigure>"):
                continue
            tag = tag_text(src, m.start())
            if re.search(r"\bcues=", tag) or re.search(r"\bidleGain=\{0\}", tag):
                continue
            out.append((name, before.count("\n") + 1))
    return out


# Thumb names joined 2026-12-24 (held-figure-motion repeat 9): Ep1224 drew a scene-local Thumb, "no lib grip has a
# thumb-forward pose", and all three seats saw it frozen in S7; lib Hand grip 'thumb' with `detent` is that pose.
HAND_NAME = re.compile(r"^(?:\w*[a-z])?(?:Hand|Thumb)s?$|^(?:Hand|Thumb)s?[A-Z]\w*$")
LIB_HANDS = {"Hand": "lib/hand", "MouseHand": "lib/mousehand", "CheckHand": "lib/nib"}
HAND_OPT_OUT = "hand-rig: not a human hand"


def lib_hand_locals(src):
    """Local names the episode imports for the lib's articulated hands."""
    out = set()
    for m in LIB_IMPORT.finditer(src):
        for name, mod in LIB_HANDS.items():
            if not m.group(2).startswith("./" + mod):
                continue
            for item in m.group(1).split(","):
                parts = item.replace("type ", "").split(" as ")
                if parts[0].strip() == name:
                    out.add((parts[1] if len(parts) > 1 else parts[0]).strip())
    return out


def hand_rolled_hands(src):
    """[(name, line)] for each episode-local hand component that draws no lib hand."""
    libs = lib_hand_locals(src)
    out = []
    for name, _props, body in components(src):
        if not HAND_NAME.match(name) or name in libs or HAND_OPT_OUT in body:
            continue
        if any(re.search(r"<" + re.escape(l) + r"\b", body) for l in libs):
            continue
        out.append((name, src.count("\n", 0, src.find(body)) + 1))
    return out


ACT_HOOK = "useFigureAct("
IDLE_OPEN = re.compile(r"<IdleFigure\b")
IDLE_CLOSE = "</IdleFigure>"


def act_aware_exports(lib_src):
    """Names of the lib file's exported components whose own body calls useFigureAct(."""
    starts = list(re.finditer(r"^export const (\w+)\s*:\s*React\.FC\b", lib_src, re.M))
    out = set()
    for i, m in enumerate(starts):
        end = starts[i + 1].start() if i + 1 < len(starts) else len(lib_src)
        if ACT_HOOK in lib_src[m.start():end]:
            out.add(m.group(1))
    return out


def act_cast(src, ep_dir, reader=None):
    """{local name: lib file} for every act-aware lib character the episode imports."""
    reader = reader or (lambda path: open(path).read())
    cast = {}
    for m in LIB_IMPORT.finditer(src):
        rel = m.group(2)
        path = os.path.normpath(os.path.join(ep_dir, rel + ("" if rel.endswith(".tsx") else ".tsx")))
        try:
            aware = act_aware_exports(reader(path))
        except OSError:
            continue
        for item in m.group(1).split(","):
            parts = item.replace("type ", "").split(" as ")
            name = parts[0].strip()
            local = (parts[1] if len(parts) > 1 else parts[0]).strip()
            if name in aware:
                cast[local] = os.path.basename(path)
    return cast


def plain_idle_without_act(src, cast):
    """[(name, line)]: an act-aware character inside a plain-child <IdleFigure> that passes no `act`."""
    out = []
    if not cast:
        return out
    for m in IDLE_OPEN.finditer(src):
        tag = tag_text(src, m.start())
        if tag.endswith("/>") or re.search(r"\bact\b", tag) or re.search(r"\bgain=\{0\}", tag):
            continue
        body_start = m.start() + len(tag)
        depth, i, end = 1, body_start, len(src)
        while depth:
            o = IDLE_OPEN.search(src, i)
            c = src.find(IDLE_CLOSE, i)
            if c < 0:
                break
            if o and o.start() < c:
                depth += 1
                i = o.end()
            else:
                depth -= 1
                i = c + len(IDLE_CLOSE)
                end = c
        body = src[body_start:end]
        if re.match(r"\s*\{\s*\(", body):
            continue  # a render-prop child receives the pose and drives its own arms
        for name in sorted(cast):
            if re.search(r"<" + re.escape(name) + r"\b", body):
                out.append((name, src.count("\n", 0, m.start()) + 1))
    return out


FINISH_OPEN = re.compile(r"<FigureFinish\b")
FINISH_CLOSE = "</FigureFinish>"
COPY_TAG = re.compile(r"<(text|tspan|Lab|Plate|Label|Note|Type|\w*(?:Tag|Label|Plate))\b")


def finish_spans(src):
    """[(start, end)] of each <FigureFinish ...> ... </FigureFinish> body (nesting respected)."""
    spans, i = [], 0
    while True:
        m = FINISH_OPEN.search(src, i)
        if not m:
            return spans
        depth, j = 1, m.end()
        while depth and j < len(src):
            o = FINISH_OPEN.search(src, j)
            c = src.find(FINISH_CLOSE, j)
            if c < 0:
                c = len(src)
            if o and o.start() < c:
                depth, j = depth + 1, o.end()
            else:
                depth, j = depth - 1, c + len(FINISH_CLOSE)
        spans.append((m.end(), j))
        i = j


def labels_in_finish(src):
    """[(what, line)] for each label painted through a FigureFinish filter."""
    texty = {name for name, _, body in components(src) if COPY_TAG.search(body.split("=>", 1)[-1])}
    out = []
    for a, b in finish_spans(src):
        inner = src[a:b]
        for m in re.finditer(r"<([A-Za-z]\w*)\b", inner):
            name = m.group(1)
            if COPY_TAG.match(m.group(0)) and name != "FigureFinish":
                what = f"<{name}>"
            elif name in texty:
                what = f"<{name}> (draws a label in its body)"
            else:
                continue
            out.append((what, src[:a + m.start()].count("\n") + 1))
    return out


def suit_without_talk(src):
    """Lines of each <Suit ...> draw that neither talks nor walks, operates or freezes."""
    out = []
    for m in re.finditer(r"<Suit\b", src):
        t = tag_text(src, m.start())
        if not re.search(r"\b(talk|walk|operate)=|gain=\{0\}", t):
            out.append(src.count("\n", 0, m.start()) + 1)
    return out


MAP_INDEX = re.compile(r"\.map\(\s*\(\s*(?:\w+\s*,\s*)?(\w+)\s*\)\s*=>")


def cloned_suit_rows(src):
    """Lines of each <Suit ...> drawn inside a .map() whose skin, hair and longHair do not vary with the index:
    one person copied down a row. Ep1202 S14 drew four council members from one tag that varied only coat,
    and all three seats named "one figure copied four times" (machine pass 2026-12-02)."""
    out = []
    for m in re.finditer(r"<Suit\b", src):
        maps = [mm for mm in MAP_INDEX.finditer(src, max(0, m.start() - 900), m.start())
                if src.count("(", mm.start(), m.start()) > src.count(")", mm.start(), m.start())]
        if not maps:
            continue
        idx = maps[-1].group(1)
        t = tag_text(src, m.start())
        varied = False
        for attr in ("skin", "hair", "longHair", "tie"):
            a = re.search(rf"\b{attr}=\{{", t)
            if a:
                val = t[a.end():a.end() + 200]
                if re.search(rf"\b{re.escape(idx)}\b", val.split("} ")[0] if "} " in val else val):
                    varied = True
        if not varied:
            out.append(src.count("\n", 0, m.start()) + 1)
    return out


def hero_name(art_path):
    try:
        hero = json.load(open(art_path)).get("casting", {}).get("hero", "")
    except (OSError, ValueError, AttributeError):
        return None
    m = re.match(r"\s*([A-Z][A-Za-z0-9]*)", str(hero or ""))
    return m.group(1) if m else None


def analyze(src, hero=None, ep_dir=None, reader=None):
    """(problems, notes) for one episode source."""
    problems, notes = [], []
    if ep_dir is not None or reader is not None:
        cast = lib_cast(src, ep_dir or ".", hero, reader)
        bad = unrigged_lib_draws(src, cast)
        for name in sorted({n for n, _ in bad}):
            lines = [str(ln) for n, ln in bad if n == name]
            what = "the hero" if name == hero else "a faced lib character (takes `emotion`)"
            problems.append(f"{name} ({cast[name]}) is {what} drawn with no beat rig at line(s) {', '.join(lines)}: "
                            f"pass cues={{[p.b(id), ...]}} where it takes them, or wrap it in <IdleFigure cues>")
    if ep_dir is not None or reader is not None:
        for name, line in plain_idle_without_act(src, act_cast(src, ep_dir or ".", reader)):
            problems.append(f"{name} at line {line} is an act-aware lib character inside a plain-child <IdleFigure> with no "
                            f"`act`: the wrapper skews it as one rigid sprite and its arms, eyes and blink never act "
                            f"(Ep1218 Dotty, Ep1223 Wedge). Pass `act` on that IdleFigure (lib/figureidle.tsx, FigureActLook)")
    for name, line in hand_rolled_hands(src):
        problems.append(f"{name} at line {line} is an episode-local hand that draws no lib hand, so it ships as a mitten "
                        f"(Ep1223 S2 and S6, every round-2 seat): draw it through lib/hand.tsx <Hand grip=\"tool\"> with the "
                        f"marker or pen as its child (sleeve, forearm, jointed fingers, thumb, knuckle shading), a thumb on a dial or "
                        f"button through <Hand grip=\"thumb\" detent={{clicks a second}}> turning the dial by thumbDetent().turns "
                        f"(Ep1224 S7, ThumbLook), <MouseHand> "
                        f"or <CheckHand>; a clock or gauge hand carries the comment '{HAND_OPT_OUT}'")
    for name, props, body in components(src):
        if re.match(r"S\d+$", name):
            continue
        human = re.search(r"\bskin\??\s*:", props) is not None
        is_hero = hero is not None and name == hero
        if not (human or is_hero):
            continue
        rigs = FIGURE_RIGS + (PROP_RIGS if is_hero else ())
        if any(r in body for r in rigs) or wrapped_everywhere(src, name, body):
            continue
        what = "the hero" if is_hero else "a human figure (takes `skin`)"
        problems.append(f"{name} is {what} and draws no lib idle rig, so it holds with breath only")
    for what, line in labels_in_finish(src):
        problems.append(f"{what} at line {line} is drawn inside <FigureFinish>, whose filter region cuts it at the "
                        f"figure's box and rims it like a body: draw labels after </FigureFinish>")
    # machine pass 2026-11-23 (figure-finish-parity): without `outline` the rim inset is w * 0.05, which on a
    # 210 px figure drawn with a 6 px ink line floats the rim 4 px inside it and every limb reads as a second,
    # ghosted outline. A note, not a fail: shipped figures without it are unchanged.
    for m in FINISH_OPEN.finditer(src):
        tag_end = src.find(">", m.end())
        if tag_end > 0 and "outline=" not in src[m.end():tag_end]:
            line = src.count("\n", 0, m.start()) + 1
            notes.append(f"<FigureFinish> at line {line} has no `outline`: pass the figure's ink line width in the "
                         f"parent's px (the lib Suit passes outline={{3.5 * s}} rimWidth={{3.2 * s}}) so the rim hugs "
                         f"the outline instead of drawing a ghost contour inside each limb")
    # machine pass 2026-12-02 (suit-figure-rigid-held, repeat 3): a lib Suit that holds the frame and does not
    # talk is the statue the panel names (Ep1202 Nauman S4, Hannan S13, staff S6). A note, not a fail: shipped
    # films are unchanged, and walking, operating or gain={0} are decisions of their own.
    quiet = suit_without_talk(src)
    if quiet:
        notes.append(f"<Suit> without `talk` at line(s) {', '.join(map(str, quiet))}: a held Suit owes talk={{1}} (a hand lifts, "
                     f"opens and returns every 2.2 s, scripts/suit_hold_check.py --talk); walk=, operate= or gain={{0}} "
                     f"are decisions and count")
    clones = cloned_suit_rows(src)
    if clones:
        notes.append(f"<Suit> drawn in a .map() at line(s) {', '.join(map(str, clones))} varies none of skin, hair, longHair or "
                     f"tie with the index: the row is one person copied (Ep1202 S14, all three seats). Index each from a "
                     f"list, as Ep1202's roll-call row does: skin={{[...][i]}} hair={{[...][i]}} longHair={{i === 1 || ...}}")
    if ("<IdleFigure" in src or "figureIdle(" in src) and "cues" not in src:
        notes.append("IdleFigure/figureIdle used without `cues`: the shift lands on humanIdle's schedule, "
                     "not inside the beat strips; pass cues={[p.b(id), ...]} for the figure's beats")
    return problems, notes


def _self_test():
    bare = ("const Person: React.FC<{x: number; skin?: string; f?: number}> = ({x, f = 0}) => {\n"
            "  const breathe = 1 + 0.014 * Math.sin(f / 16);\n  return <g />;\n};\n"
            "const S1: React.FC<SceneProps> = ({p}) => <svg><Person x={1} f={p.f} /></svg>;\n")
    wrapped = bare.replace("<Person x={1} f={p.f} />",
                           "<IdleFigure f={p.f} x={1} footY={2} cues={[p.b(3)]}><Person x={1} f={p.f} /></IdleFigure>")
    half = wrapped + "const S2: React.FC<SceneProps> = ({p}) => <svg><Person x={2} /></svg>;\n"
    inner = bare.replace("const breathe = 1 + 0.014 * Math.sin(f / 16);", "const pose = figureIdle(f, 0, 1, cues);")
    hero_bare = "const Reels: React.FC<{f: number; x: number}> = ({f, x}) => {\n  const bob = 3 * Math.sin(f / 19);\n  return <g />;\n};\n"
    hero_rig = hero_bare.replace("const bob = 3 * Math.sin(f / 19);", "const st = strike(f, 30);")
    prop = "const Lamp: React.FC<{f: number}> = ({f}) => <g />;\n"
    cases = [
        ("breath-only Person fails", analyze(bare)[0], 1),
        ("Person wrapped at its one use passes", analyze(wrapped)[0], 0),
        ("Person wrapped at one of two uses fails", analyze(half)[0], 1),
        ("Person calling figureIdle passes", analyze(inner)[0], 0),
        ("sine-bob hero fails", analyze(hero_bare, "Reels")[0], 1),
        ("hero with a strike passes", analyze(hero_rig, "Reels")[0], 0),
        ("a plain prop is not a figure", analyze(prop, "Reels")[0], 0),
    ]
    lib = {"lib/forest.tsx": "export const VoteTree: React.FC<{x: number; emotion?: string; cues?: number[]}> = () => null;\n"
                             "export const KettleLake: React.FC<{x: number; ice?: number}> = () => null;\n"}
    rd = lambda path: lib[os.path.relpath(path, "ep").replace(os.sep, "/")] if os.path.relpath(path, "ep").replace(os.sep, "/") in lib else (_ for _ in ()).throw(OSError(path))
    imp = "import {VoteTree, KettleLake} from './lib/forest';\n"
    lib_bare = imp + "const S1: React.FC<SceneProps> = ({p}) => <svg><HeldTravel f={f}><VoteTree x={1} emotion={f > 3 ? 'a' : 'b'} /></HeldTravel><KettleLake x={2} /></svg>;\n"
    lib_cued = lib_bare.replace("<VoteTree x={1}", "<VoteTree x={1} cues={[p.b(2)]}")
    lib_wrapped = lib_bare.replace("<VoteTree x={1} emotion={f > 3 ? 'a' : 'b'} />",
                                   "<IdleFigure f={f} x={1} footY={2} cues={[p.b(2)]}><VoteTree x={1} /></IdleFigure>")
    lib_frozen = lib_bare.replace("<VoteTree x={1}", "<VoteTree x={1} idleGain={0}")
    cases += [
        ("faced lib character in a light sweep only fails", analyze(lib_bare, None, "ep", rd)[0], 1),
        ("faced lib character with cues passes", analyze(lib_cued, None, "ep", rd)[0], 0),
        ("faced lib character in IdleFigure passes", analyze(lib_wrapped, None, "ep", rd)[0], 0),
        ("idleGain={0} is a decision", analyze(lib_frozen, None, "ep", rd)[0], 0),
        ("a faceless lib prop is not cast", analyze(lib_cued, "KettleLake", "ep", rd)[0], 1),
    ]
    fin = ("const Parka: React.FC<{f: number; x: number; tag?: string}> = ({f, x, tag}) => (\n  <>\n"
           "  <FigureFinish x={x} footY={1} w={2} h={3}>\n    <IdleFigure f={f} x={x} footY={1} h={3} cues={[1]}><g /></IdleFigure>\n"
           "    {tag && <Lab text={tag} x={x} y={0} size={20} />}\n  </FigureFinish>\n  </>\n);\n")
    fin_ok = fin.replace("    {tag && <Lab text={tag} x={x} y={0} size={20} />}\n  </FigureFinish>\n",
                         "  </FigureFinish>\n    {tag && <Lab text={tag} x={x} y={0} size={20} />}\n")
    badge = ("const Badge: React.FC<{x: number}> = ({x}) => <g><text x={x}>A</text></g>;\n"
             "const S1: React.FC<SceneProps> = ({p}) => <svg><FigureFinish x={1} footY={1} w={2} h={3}>"
             "<IdleFigure f={p.f} x={1} footY={1} h={3} cues={[1]}><g /></IdleFigure><Badge x={1} /></FigureFinish></svg>;\n")
    cases += [
        ("a Lab inside FigureFinish fails", analyze(fin)[0], 1),
        ("the same Lab after </FigureFinish> passes", analyze(fin_ok)[0], 0),
        ("a local component that draws <text> inside FigureFinish fails", analyze(badge)[0], 1),
    ]
    alib = {"lib/permit.tsx": "export const Dotty: React.FC<{x: number; armL?: number}> = ({x}) => {\n  const act = useFigureAct();\n  return null;\n};\n"
                              "export const Stamp: React.FC<{x: number}> = () => null;\n"}
    ard = lambda path: alib[os.path.relpath(path, "ep").replace(os.sep, "/")] if os.path.relpath(path, "ep").replace(os.sep, "/") in alib else (_ for _ in ()).throw(OSError(path))
    aimp = "import {Dotty, Stamp} from './lib/permit';\n"
    plain = aimp + "const S1: React.FC<SceneProps> = ({p}) => <svg><IdleFigure f={p.f} x={1} footY={2} cues={[p.b(1)]}><g data-overlap=\"ok\"><Dotty x={1} /></g></IdleFigure></svg>;\n"
    cases += [
        ("an act-aware character in a plain-child IdleFigure fails", analyze(plain, None, "ep", ard)[0], 1),
        ("the same with `act` passes", analyze(plain.replace("cues={[p.b(1)]}>", "cues={[p.b(1)]} act>"), None, "ep", ard)[0], 0),
        ("a render-prop child passes", analyze(plain.replace("<g data-overlap=\"ok\"><Dotty x={1} /></g>", "{(pose) => <Dotty x={1} armL={pose.armL} />}"), None, "ep", ard)[0], 0),
        ("gain={0} is a decision", analyze(plain.replace("cues={[p.b(1)]}>", "cues={[p.b(1)]} gain={0}>"), None, "ep", ard)[0], 0),
        ("a non-act lib prop in a plain child passes", analyze(plain.replace("<Dotty x={1} />", "<Stamp x={1} />"), None, "ep", ard)[0], 0),
    ]
    mitten = "const Hand: React.FC<{x: number; y: number}> = ({x, y}) => (\n  <g><path d=\"M0 0\" /></g>\n);\n"
    via_lib = ("import {Hand as LibHand, HandPencil} from './lib/hand';\n"
               "const PenHand: React.FC<{f: number; x: number; y: number}> = ({f, x, y}) => (\n  <LibHand f={f} x={x} y={y} s={0.5}><HandPencil /></LibHand>\n);\n")
    cases += [
        ("an episode-local mitten Hand fails", analyze(mitten)[0], 1),
        ("a PencilHand that draws no lib hand fails", analyze(mitten.replace("const Hand:", "const PencilHand:"))[0], 1),
        ("a hand component drawn through lib Hand passes", analyze(via_lib)[0], 0),
        ("a clock hand with the opt-out passes", analyze(mitten.replace("<g>", "<g>{/* hand-rig: not a human hand */}"))[0], 0),
        ("Handset is not a hand", analyze(mitten.replace("const Hand:", "const Handset:"))[0], 0),
        ("Ep1224's scene-local Thumb fails", analyze(mitten.replace("const Hand:", "const Thumb:"))[0], 1),
        ("a Thumb drawn through lib Hand grip thumb passes", analyze(via_lib.replace("const PenHand:", "const Thumb:"))[0], 0),
        ("Thumbnail is not a thumb", analyze(mitten.replace("const Hand:", "const Thumbnail:"))[0], 0),
    ]
    bad = [n for n, got, want in cases if len(got) != want]
    no_cues = analyze(wrapped.replace("cues={[p.b(3)]}", ""))[1]
    if not no_cues:
        bad.append("IdleFigure without cues should note")
    suit = "const S1: React.FC<SceneProps> = ({p}) => <svg><Suit f={p.f} x={1} y={2} cues={[p.b(1)]} /></svg>;\n"
    if not any("without `talk`" in n for n in analyze(suit)[1]):
        bad.append("a Suit without talk should note")
    if any("without `talk`" in n for n in analyze(suit.replace("cues=", "talk={1} cues="))[1]):
        bad.append("a talking Suit should not note")
    row = "const S1: React.FC<SceneProps> = ({p}) => <svg>{[0, 1].map((i) => <Suit key={i} f={p.f} x={i} y={2} talk={1} coat={i ? 'a' : 'b'} />)}</svg>;\n"
    if not any("one person copied" in n for n in analyze(row)[1]):
        bad.append("a Suit row varying only coat should note")
    if any("one person copied" in n for n in analyze(row.replace("coat=", "skin={['#a', '#b'][i]} coat="))[1]):
        bad.append("a Suit row indexing skin should not note")
    if not any("no `outline`" in n for n in analyze(fin_ok)[1]):
        bad.append("FigureFinish without outline should note")
    if any("no `outline`" in n for n in analyze(fin_ok.replace("w={2} h={3}>", "w={2} h={3} outline={4}>"))[1]):
        bad.append("FigureFinish with outline should not note")
    print("figure_rig_check self-test:", "FAIL " + "; ".join(bad) if bad else f"PASS ({len(cases) + 3} cases)")
    return 1 if bad else 0


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("targets", nargs="*")
    ap.add_argument("--art", default=ART)
    ap.add_argument("--self-test", action="store_true")
    a = ap.parse_args(argv)
    if a.self_test:
        return _self_test()
    targets = a.targets
    if not targets:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        from caption_band_check import default_targets
        targets = default_targets()
    if not targets:
        print("figure_rig_check: no episode file found")
        return 2
    hero = hero_name(a.art)
    worst = 0
    for t in targets:
        problems, notes = analyze(open(t).read(), hero, os.path.dirname(os.path.abspath(t)))
        rel = os.path.relpath(t, REPO)
        for n in notes:
            print(f"  NOTE  {rel}: {n}")
        if problems:
            for p in problems:
                print(f"  FAIL  {rel}: {p}")
            hands = [p for p in problems if "episode-local hand" in p]
            rigless = [p for p in problems if "inside <FigureFinish>" not in p and p not in hands]
            if rigless:
                print(f"figure_rig_check: {len(rigless)} held figure(s) without a rig in {rel}: "
                      + ", ".join(p.split(' ')[0] for p in rigless) + f". {REMEDY}")
            if hands:
                print(f"figure_rig_check: {len(hands)} hand-rolled hand(s) in {rel}: "
                      + ", ".join(p.split(' ')[0] for p in hands) + "; draw each through lib/hand.tsx <Hand>")
            if len(rigless) + len(hands) < len(problems):
                print(f"figure_rig_check: {len(problems) - len(rigless) - len(hands)} label(s) painted through a FigureFinish "
                      f"filter in {rel}; move each after </FigureFinish>")
            worst = 1
        else:
            print(f"figure_rig_check: {rel} clean (hero {hero or 'not named'}; every human figure and faced lib character carries a lib rig)")
    return worst


if __name__ == "__main__":
    sys.exit(main())
