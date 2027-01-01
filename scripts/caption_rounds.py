#!/usr/bin/env python3
"""GATE B's round ledger: one target per rewrite, the scorer anchored, and the owner's cycle cap.

WHY THIS EXISTS (machine pass 2026-10-15; queue: caption-scorer-plateau, five entries, repeat
offender). Gate B scored 8.16, 8.34, 8.06 (10-09), 8.12 to 8.57 over five rounds (10-10), 7.3 to
7.9 over FIFTEEN rounds (10-11), 7.8 to 8.1 over six (10-15) and 8.0 to 8.42 over twenty-five
(10-07), every time with zero hard fails. Two things kept it there, and both are mechanical:

1. RE-ANCHORING. Each round's scorer graded from scratch, so a criterion whose text had not
   changed moved by a few tenths either way and the "weakest criterion" hopped from Hook to
   hashtags to POV. The rewrite chased whichever one the last card named and undid the round
   before. Fix: the scorer gets the previous card AND the line diff, and holds the score of any
   criterion whose lines did not change unless it names what changed its mind (scorer.md).
2. NO TARGET RULE AND NO CAP. The rubric has carried `max_revision_cycles: 5` all along and
   nothing read it. Fix: this ledger picks the rewrite's ONE target, the criterion with the largest
   weighted shortfall (weight x (threshold - score)), and keeps it until it reaches the threshold
   or fails to rise twice, so a rewrite stops spending its edit on hashtags while the Hook is the
   shortfall. At the cap, with zero hard fails, it says STOP and names the best round to ship, and
   the email discloses that card. Hard fails are never capped: they are fixed or nothing ships.

THE EDITOR READS BEFORE THE SCORER (machine pass 2026-12-07; queue caption-editor-before-gate-b). On
12-07 the caption cleared round 5 at 8.48, and only then did the film editor read it against the claims
and hard-block it: a definition (c12) set beside a vendor AI claim (c20), "still requires" reading as
APD drones flying themselves, a closing line contradicting c17. Gate B always said "editor then
scorer", and nothing checked the order, so accuracy was first read after the cap. Now `record`
refuses a round whose post.txt (and claims.json) the editor has not read: the editor writes
out/dispatch/editor_caption.json {"ship": true|false, "findings": [...]} after reading post.txt
against claims.json, `editor-stamp` binds a ship verdict to the sha256 of both, and every recorded
round must carry one. `verify` asks the same of the final post.txt, so an edit after the cap is read too.

It changes no threshold. `rubric.ship_threshold` and `max_revision_cycles` are read from
config/linkedin_caption_rubric.yaml and never written.

    python3 scripts/caption_rounds.py editor-stamp   # after the editor's claims read, BEFORE each scorer
    python3 scripts/caption_rounds.py editor-stamp --apply-fixes   # same, applying its word-for-word fixes
    python3 scripts/caption_rounds.py record --card out/dispatch/caption_card.json   # after each scorer card
    python3 scripts/caption_rounds.py status       # the target, the diff for the next scorer, STOP or GO
    python3 scripts/caption_rounds.py brief        # BEFORE the first draft: Hook pattern + lowest criteria
    python3 scripts/caption_rounds.py verify       # the final card is a recorded round (preflight, advisory)
    python3 scripts/caption_rounds.py --self-test

Exit codes: 0 = SHIP (passed) or STOP (cap reached, ship the named best round), 3 = GO (rewrite
the named target), 1 = an error or a hard fail at the cap (fix it, nothing ships with a hard fail).
"""
import argparse
import difflib
import hashlib
import json
import os
import re
import shutil
import sys
import tempfile

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
RUBRIC = os.path.join(REPO, "config", "linkedin_caption_rubric.yaml")
POST = os.path.join(REPO, "out", "dispatch", "post.txt")
EDITOR = os.path.join(REPO, "out", "dispatch", "editor_caption.json")
CLAIMS = os.path.join(REPO, "out", "dispatch", "claims.json")
LEDGER = os.path.join(REPO, "out", "dispatch", "caption_rounds.json")


def rubric_numbers(path=RUBRIC):
    """(threshold, max cycles, {criterion name: weight}) read from the YAML without a YAML dep."""
    text = open(path).read()
    thr = float(re.search(r"ship_threshold:\s*([\d.]+)", text).group(1))
    cap = int(re.search(r"max_revision_cycles:\s*(\d+)", text).group(1))
    weights = {}
    for m in re.finditer(r'-\s*name:\s*"([^"]+)"\s*\n\s*weight:\s*([\d.]+)', text):
        weights[m.group(1)] = float(m.group(2))
    return thr, cap, weights


def key(name):
    return re.sub(r"[^a-z]", "", name.lower().split("(")[0].split("/")[0])


def card_scores(card, weights):
    """{rubric criterion name: score} from either scorer shape (criteria list or scores dict)."""
    raw = {}
    if isinstance(card.get("criteria"), list):
        raw = {c["name"]: float(c["score"]) for c in card["criteria"]}
    elif isinstance(card.get("scores"), dict):
        raw = {k: float(v) for k, v in card["scores"].items()}
    out = {}
    for name in weights:
        k = key(name)
        hit = [v for n, v in raw.items() if key(n) and (key(n).startswith(k[:8]) or k.startswith(key(n)[:8]))]
        if not hit:
            raise ValueError(f"the card has no score for rubric criterion {name!r} (card names: {sorted(raw)})")
        out[name] = hit[0]
    return out


def load(path=LEDGER):
    return json.load(open(path)) if os.path.exists(path) else {"rounds": []}


def save(data, path=LEDGER):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with tempfile.NamedTemporaryFile("w", dir=os.path.dirname(path), delete=False) as s:
        json.dump(data, s, indent=2)
        s.write("\n")
    os.replace(s.name, path)


def total(scores, weights):
    return round(sum(scores[n] * w for n, w in weights.items()) / sum(weights.values()), 3)


def pick_target(rounds, thr, weights):
    """The criterion with the largest weighted shortfall, kept until it clears or stalls twice."""
    last = rounds[-1]["scores"]
    short = {n: weights[n] * (thr - last[n]) for n in weights if last[n] < thr}
    if not short:
        return None
    prev = rounds[-2].get("target") if len(rounds) >= 2 else None
    if prev in short:
        hist = [r["scores"][prev] for r in rounds if r.get("target") == prev or r is rounds[-1]]
        stalled = len(hist) >= 3 and hist[-1] <= hist[-2] <= hist[-3]
        if not stalled:
            return prev
        short.pop(prev)
        if not short:
            return prev
    return max(short, key=lambda n: (short[n], weights[n]))


def plateaued(rounds):
    """THE ROUNDS STOP WHEN THEY STOP PAYING (owner, December 10th, 2026: "At most, you should be
    hitting three rounds. Ever. And really only one or two." and "You can spend no more than like ten
    percent of runs on review."). Measured December 1st to 16th: rounds 4 and 5 added 0.0 to 0.2 and the
    12-16 caption scored 7.58, 7.58, 7.58 in rounds 3 to 5. A clean round that does not score above
    the best clean round before it means the rewrites have run dry: ship the best round now."""
    if len(rounds) < 2 or rounds[-1]["hard_fails"]:
        return False
    earlier = [r["total"] for r in rounds[:-1] if not r["hard_fails"]]
    return bool(earlier) and rounds[-1]["total"] <= max(earlier)


def decide(data, thr, cap, weights):
    rounds = data["rounds"]
    if not rounds:
        return 1, "no round recorded yet; run the scorer, then `record --card`"
    last = rounds[-1]
    best = max(rounds, key=lambda r: (not r["hard_fails"], r["total"]))
    if not last["hard_fails"] and last["total"] >= thr:
        return 0, f"SHIP round {len(rounds)}: {last['total']:.2f} >= {thr} with zero hard fails"
    if len(rounds) >= cap:
        if best["hard_fails"]:
            return 1, (f"HARD FAIL at the cap ({len(rounds)} of {cap} rounds): {best['hard_fails']}. "
                       "A hard fail is never capped; fix it and score again.")
        return 0, (f"STOP at the cap ({len(rounds)} of {cap} rounds, rubric max_revision_cycles). Ship round "
                   f"{rounds.index(best) + 1} ({best['total']:.2f}, zero hard fails, post sha {best['sha'][:12]}); "
                   f"restore its text from caption_rounds.json if post.txt has moved on, and put its card in the "
                   f"email as below the {thr} bar. Do not start round {len(rounds) + 1}.")
    if last["hard_fails"]:
        return 3, f"GO round {len(rounds) + 1}: fix the hard fail(s) first: {last['hard_fails']}"
    if plateaued(rounds):
        return 0, (f"STOP on a flat round (round {len(rounds)} scored {last['total']:.2f}, not above the best "
                   f"clean round). Ship round {rounds.index(best) + 1} ({best['total']:.2f}, zero hard fails, post "
                   f"sha {best['sha'][:12]}); restore its text from caption_rounds.json if post.txt has moved on, "
                   f"and put its card in the email as below the {thr} bar. Do not start round {len(rounds) + 1}.")
    t = last.get("target")
    return 3, (f"GO round {len(rounds) + 1} of {cap}: rewrite for ONE target, {t!r} "
               f"(scored {last['scores'][t]:.2f}, weight {weights[t]}). Leave the other lines alone.")


def _sha_file(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest() if os.path.exists(path) else None


EDITOR_REMEDY = ("give the editor agent post.txt and claims.json, have it write out/dispatch/editor_caption.json "
                 "{\"ship\": true|false, \"findings\": [{\"line\": \"...\", \"claim\": \"c..\", \"risk\": \"...\", "
                 "\"fix\": \"...\"}]}, apply its fixes, then run `caption_rounds.py editor-stamp`")


def apply_verbatim_fixes(text, findings):
    """(new_text, applied, problem). Each finding's `line` must occur exactly once in text and is
    replaced by its `fix`; a finding with no fix is advice and is skipped. Any `line` that is not
    found word for word, or is found twice, is a problem and nothing is applied."""
    out, applied = text, 0
    for f in findings or []:
        if not isinstance(f, dict) or not str(f.get("fix") or "").strip():
            continue
        line, fix = str(f.get("line") or ""), str(f["fix"])
        if not line.strip():
            return text, 0, f"a finding carries a fix {fix[:60]!r} but no `line` quoting the words it replaces"
        n = out.count(line)
        if n != 1:
            return text, 0, (f"the finding's line {line[:60]!r} occurs {n} times in post.txt, so its fix is not a "
                             "word-for-word replacement")
        out = out.replace(line, fix, 1)
        applied += 1
    return out, applied, None


def editor_stamp(post=POST, ledger=LEDGER, editor=EDITOR, claims=CLAIMS, apply_fixes=False):
    """Bind the editor's ship verdict to the current post.txt and claims.json. (0, msg) or (1, msg).

    APPLY THE EDITOR'S OWN WORDS (machine pass 2026-12-27; queue editor-stamp-verbatim-fix 12-26 and
    caption-editor-stamp-verbatim-fixes 12-22). A ship verdict with a word-for-word fix could not be
    applied and stamped, because any post.txt newer than the verdict is refused, so 12-22 (rounds 1 and 2)
    and 12-26 (read 3) each paid an extra editor read for text the editor had already written. With
    `apply_fixes`, on the post.txt the editor read (not newer than its verdict), this replaces each
    finding's quoted `line` with its `fix`, writes post.txt and binds the stamp to the result. The fixed
    text is the read text plus the editor's own verbatim words, so it is read. A line that is not
    quoted exactly once refuses, as does any hand edit, and the run re-reads as before."""
    try:
        rec = json.load(open(editor))
    except (OSError, ValueError):
        return 1, f"editor-stamp: no editor verdict at {editor}. {EDITOR_REMEDY}"
    if rec.get("ship") is not True:
        return 1, f"editor-stamp: the editor's verdict is ship {rec.get('ship')!r}; fix its findings and read again"
    if not os.path.exists(post):
        return 1, f"editor-stamp: {post} is missing"
    if os.path.getmtime(editor) < os.path.getmtime(post):
        return 1, ("editor-stamp: post.txt changed after the editor's verdict was written; a rewrite the editor "
                   f"has not read is not stamped. Apply its verbatim fixes with `editor-stamp --apply-fixes` on "
                   f"the text it read instead of by hand. {EDITOR_REMEDY}")
    applied = 0
    data = load(ledger)
    fixed = data.setdefault("editor_fixed", [])
    # a text this command already produced is never fixed again (a fix that contains its own line would
    # otherwise compound on a second call and stamp words the editor never wrote)
    if apply_fixes and _sha_file(post) not in fixed:
        text = open(post).read()
        new, applied, problem = apply_verbatim_fixes(text, rec.get("findings"))
        if problem:
            return 1, f"editor-stamp --apply-fixes: {problem}; post.txt is unchanged. {EDITOR_REMEDY}"
        if applied:
            mt = os.path.getmtime(editor)
            open(post, "w").write(new)
            os.utime(post, (mt, mt))    # read text plus the editor's own words: not newer than its verdict
            fixed.append(_sha_file(post))
    read = {"post": _sha_file(post), "claims": _sha_file(claims)}
    reads = data.setdefault("editor_reads", [])
    if read not in reads:
        reads.append(read)
    save(data, ledger)
    tail = (f", after applying {applied} verbatim fix(es); rerun GATE A (caption_check.py) on the new post.txt"
            if applied else "")
    return 0, f"editor-stamp: the editor's ship verdict is bound to post.txt {read['post'][:12]}{tail}"


def editor_read(data, text, claims=CLAIMS):
    """True when this exact caption text was stamped by the editor against the current claims."""
    want = {"post": hashlib.sha256(text.encode()).hexdigest(), "claims": _sha_file(claims)}
    return want in data.get("editor_reads", [])


def record(card_path, post=POST, ledger=LEDGER, rubric=RUBRIC, claims=CLAIMS):
    thr, cap, weights = rubric_numbers(rubric)
    card = json.load(open(card_path))
    text = open(post).read()
    data = load(ledger)
    if not editor_read(data, text, claims):
        raise ValueError(f"refused: the editor has not read this post.txt against claims.json, and Gate B is "
                         f"editor THEN scorer (12-07 cleared the bar before the editor's first read). {EDITOR_REMEDY}")
    scores = card_scores(card, weights)
    r = {"sha": hashlib.sha256(text.encode()).hexdigest(), "text": text, "scores": scores,
         "total": total(scores, weights), "hard_fails": list(card.get("hard_fails") or [])}
    last = data["rounds"][-1] if data["rounds"] else None
    if last and (last["sha"], last["scores"], last["hard_fails"]) == (r["sha"], r["scores"], r["hard_fails"]):
        # 2026-12-03: round 1 recorded twice (stdin, then the file) read "round 4 of 5" after three
        # real rounds and spent a cycle of the rubric's cap. Same text, same card is not a round.
        raise ValueError(f"refused: this card and post.txt are identical to round {len(data['rounds'])}, "
                         "already recorded; rescore after a rewrite, not the same round twice")
    data["rounds"].append(r)
    r["target"] = pick_target(data["rounds"], thr, weights)
    save(data, ledger)
    return data


def status(ledger=LEDGER, rubric=RUBRIC, post=POST):
    thr, cap, weights = rubric_numbers(rubric)
    data = load(ledger)
    code, msg = decide(data, thr, cap, weights)
    rounds = data["rounds"]
    if rounds:
        print("rounds: " + ", ".join(f"{r['total']:.2f}" for r in rounds))
    print(msg)
    if code == 3 and rounds:
        print("\nFor the NEXT scorer (scorer.md, caption section): the previous card, and the lines that changed.")
        print("PREVIOUS SCORES: " + json.dumps(rounds[-1]["scores"]))
        if os.path.exists(post) and len(rounds) >= 1:
            cur = open(post).read()
            if cur != rounds[-1]["text"]:
                print("DIFF vs the last scored text:")
                for line in difflib.unified_diff(rounds[-1]["text"].splitlines(), cur.splitlines(),
                                                 "scored", "now", lineterm="", n=0):
                    print("  " + line)
    return code


CARD = os.path.join(REPO, "out", "dispatch", "caption_score.json")


def verify(card_path=CARD, ledger=LEDGER, rubric=RUBRIC, post=POST, claims=CLAIMS):
    """THE FINAL CARD MUST BE A ROUND THE LEDGER SAW (machine pass 2026-11-13; queue:
    caption-scorer-hair-under-bar, repeat 5). 11-11 and 11-13 each shipped a card reading "round 5
    of 5, below the bar" while caption_rounds.json held none and one round respectively, so the
    one-target rule never ran and the per-round cards a root cause needs were gone both times.
    (0, msg) when the final card's scores are a recorded round, and a below-bar card sits on a
    ledger that reached the rubric's cap; (1, msg) naming what is missing otherwise."""
    thr, cap, weights = rubric_numbers(rubric)
    if not os.path.exists(card_path):
        return 0, f"no final caption card at {card_path} yet; nothing to verify"
    card = json.load(open(card_path))
    scores = card_scores(card, weights)
    tot = total(scores, weights)
    data = load(ledger)
    rounds = data["rounds"]
    seen = [i + 1 for i, r in enumerate(rounds)
            if all(abs(r["scores"][n] - scores[n]) < 1e-6 for n in weights)]
    problems = []
    if not seen:
        problems.append(f"the final card ({tot:.2f}) is not any round in the ledger ({len(rounds)} recorded); "
                        f"run `caption_rounds.py record --card <card>` after EVERY scorer card")
    if tot < thr and not card.get("hard_fails") and len(rounds) < cap and not plateaued(rounds):
        problems.append(f"the card ships below the {thr} bar but the ledger recorded {len(rounds)} of the "
                        f"{cap} rounds the STOP rule needs and no round came in flat; record each round, then follow status's target")
    if os.path.exists(post) and not editor_read(data, open(post).read(), claims):
        problems.append("the editor has not read the final post.txt against claims.json (an edit after the last "
                        f"stamped round counts); {EDITOR_REMEDY}")
    if problems:
        return 1, "caption_rounds verify: FAIL\n  " + "\n  ".join(problems)
    return 0, (f"caption_rounds verify: ok, the final card is round {seen[-1]} of {len(rounds)} recorded "
               f"({tot:.2f}, bar {thr})")


def rubric_anchors(path=RUBRIC):
    """({criterion name: its '10' anchor text}, the Hook pattern line) read from the rubric YAML."""
    text = open(path).read()
    tens = {}
    for m in re.finditer(r'-\s*name:\s*"([^"]+)"\s*\n\s*weight:\s*[\d.]+\s*\n\s*10:\s*"([^"]+)"', text):
        tens[m.group(1)] = m.group(2)
    pm = re.search(r'^\s*pattern:\s*"([^"]+)"', text, re.M)
    return tens, (pm.group(1) if pm else "")


def archived_cards(root=REPO):
    """[(date, {criterion: score})] for every shipped caption card that kept per-criterion scores."""
    import glob
    _thr, _cap, weights = rubric_numbers()
    out = []
    for path in sorted(glob.glob(os.path.join(root, "runs", "*", "caption_score.json"))):
        try:
            out.append((os.path.basename(os.path.dirname(path)), card_scores(json.load(open(path)), weights)))
        except (OSError, ValueError, KeyError, TypeError):
            continue      # a totals-only card (round, history) has no criteria to learn from
    return out


# A STORY THAT IS NOT IN FORCE (machine pass 2026-12-18; queue caption-draft-bid-tense). The 12-18 caption's
# first editor read returned ship false with nine findings, five of them present tense describing a bid's
# requirements as a running system ("the vendor photographs", "it takes random photos"). The claims file
# already said "it's a bid", so brief reads it and puts the tense rule in front of the first draft.
NOT_IN_FORCE = re.compile(r"(?i)\b(invitation to bid|bids? (?:are )?due|ITB|RFP|RFQ|request for proposals?|"
                          r"proposed (?:rule|regulation|bill)|planned bill|draft (?:rule|regulation|bill)|"
                          r"not an award|not a contract)\b")


def not_in_force(claims=CLAIMS):
    """The phrases in claims.json (story, verdict, language rules) that mark the story as a bid or a proposal."""
    try:
        c = json.load(open(claims))
    except (OSError, ValueError):
        return []
    text = " ".join([str(c.get("story", "")), str(c.get("fact_check_verdict", "")),
                     " ".join(map(str, c.get("language_rules") or []))])
    return sorted({m.group(1).lower() for m in NOT_IN_FORCE.finditer(text)})


def brief(cards=None, rubric=RUBRIC, last=6, claims=CLAIMS):
    """THE LEVERS BEFORE ROUND 1 (machine pass 2026-11-06; queue: caption-scorer-hair-under-bar,
    10-31, 11-01, 11-02, repeat 2). Three runs in a row took four to seven rounds to clear 8.5 by a
    few hundredths, and the round that cleared was a hashtag swap or a readability trim, levers a
    first draft can pull for free. The ledger only names a target AFTER a card, so the first draft
    never saw them. This prints, before the first scorer, the rubric's Hook pattern and the criteria
    that finished lowest on the shipped cards that kept their scores, each with its '10' anchor."""
    thr, cap, weights = rubric_numbers(rubric)
    tens, pattern = rubric_anchors(rubric)
    cards = archived_cards() if cards is None else cards
    recent = cards[-last:]
    print(f"BEFORE THE FIRST SCORER, the levers (bar {thr}, cap {cap} rounds):")
    print(f"  HOOK PATTERN, from the first draft: {pattern}")
    # THE LINE 1 CEILING (machine pass 2027-01-01; queue caption-fold-line1-limit). The 12-31 writer was
    # briefed to 100 characters, one past what caption_check's FOLD row computes, and paid a round for it.
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        from caption_check import line1_ceiling, TAKE_MIN_VISIBLE, FOLD
        print(f"  LINE 1 CEILING: {line1_ceiling(1)} characters at most when line 2 follows one newline, "
              f"{line1_ceiling(2)} after a blank line (the FOLD row needs {TAKE_MIN_VISIBLE} characters of "
              f"line 2 inside the first {FOLD})")
    except ImportError:                                    # pragma: no cover
        pass
    # THE TAKE IS THE POST'S OWN (machine pass 2026-12-18; queue caption-first-draft-below-7). On 12-17 the first
    # draft scored 6.98 and the cap ended at 7.55 with hook and take lowest, because the editor's attribution
    # fixes moved the post's position onto a source. Facts carry attribution; the take does not.
    print("  THE TAKE, from the first draft: line 2 states the post's own position as its own claim, written "
          "as the post's view and never attributed to a source, so an editor's attribution fix lands on the facts "
          "and the take survives")
    hits = not_in_force(claims)
    if hits:
        print(f"  NOT IN FORCE (claims.json: {', '.join(hits)}): every requirement is what the document asks for, "
              "never a running system. Write \"the vendor has to\", \"the bid asks for\", \"would\", never "
              "\"the vendor photographs\" or \"it takes\" (12-18: five of the editor's nine round 1 findings)")
    if not recent:
        print("  no shipped card kept per-criterion scores yet; target the Hook and the hashtags anyway")
        return 0
    short = {n: sum(weights[n] * max(0.0, thr - sc[n]) for _d, sc in recent) / len(recent) for n in weights}
    low = {n: sum(1 for _d, sc in recent if min(sc.values()) == sc[n] < max(sc.values())) for n in weights}
    ranked = sorted(weights, key=lambda n: (-short[n], -low[n], -weights[n]))
    print(f"  from {len(recent)} shipped card(s) with scores ({', '.join(d for d, _ in recent)}):")
    for n in ranked[:3]:
        mean = sum(sc[n] for _d, sc in recent) / len(recent)
        print(f"  - {n}: mean {mean:.2f}, lowest criterion on {low[n]} card(s). A 10 reads: {tens.get(n, '')}")
    print("  Write all three into the FIRST draft; the ledger's one-target rule starts at round 2.")
    return 0


def _self_test():
    tens, pattern = rubric_anchors()
    assert pattern.startswith("line 1 is the number") and len(tens) == 7, (pattern, len(tens))
    _thr, _cap, wts = rubric_numbers()
    nm = list(wts)
    fake = [("2026-11-01", {**{n: 8.5 for n in nm}, nm[-1]: 8.2, nm[3]: 8.3}),
            ("2026-11-02", {**{n: 8.6 for n in nm}, nm[-1]: 8.3})]
    import io
    import contextlib
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        brief(fake)
    lines = buf.getvalue().splitlines()
    assert "HOOK PATTERN" in lines[1] and "LINE 1 CEILING: 99 " in lines[2] and "98 after" in lines[2], lines
    assert "THE TAKE" in lines[3], lines
    assert any(nm[-1] in ln for ln in lines[4:7]), lines
    tmp = tempfile.mkdtemp()
    try:
        bid = os.path.join(tmp, "bid.json")
        json.dump({"story": "Alaska DMV ITB 2027-0200-0183", "language_rules": ["it's a bid, not an award"]}, open(bid, "w"))
        news = os.path.join(tmp, "news.json")
        json.dump({"story": "a lease decision was reconsidered", "language_rules": []}, open(news, "w"))
        assert not_in_force(bid) == ["itb", "not an award"], not_in_force(bid)
        assert not_in_force(news) == [] and not_in_force(os.path.join(tmp, "absent.json")) == []
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            brief(fake, claims=bid)
        assert "NOT IN FORCE" in buf.getvalue() and "has to" in buf.getvalue(), buf.getvalue()
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            brief(fake, claims=news)
        assert "NOT IN FORCE" not in buf.getvalue()
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    tmp = tempfile.mkdtemp()
    try:
        post, ledger, card, editor, claims = (os.path.join(tmp, n) for n in
                                              ("post.txt", "rounds.json", "card.json", "editor.json", "claims.json"))
        open(claims, "w").write('{"claims": [{"id": "c17"}]}')
        import functools
        rec_ = functools.partial(globals()["record"], claims=claims)

        def stamp(ship=True):
            json.dump({"ship": ship, "findings": []}, open(editor, "w"))
            return editor_stamp(post, ledger, editor, claims)
        thr, cap, weights = rubric_numbers()
        assert thr == 8.5 and cap >= 1 and len(weights) == 7, (thr, cap, weights)
        names = list(weights)
        hook, pov, tags = names[0], names[1], names[-1]

        def score(over, hard=()):
            s = {n: 8.6 for n in names}
            s.update(over)
            json.dump({"criteria": [{"name": n, "score": v, "weight": weights[n]} for n, v in s.items()],
                       "hard_fails": list(hard)}, open(card, "w"))

        def rnd(over, text, hard=()):
            open(post, "w").write(text)
            assert stamp()[0] == 0
            score(over, hard)
            return rec_(card, post, ledger)

        # 12-07 (caption-editor-before-gate-b): no round is recorded on text the editor has not read
        open(post, "w").write("unread")
        score({})
        try:
            rec_(card, post, ledger)
            raise AssertionError("a round the editor never read was recorded")
        except ValueError as exc:
            assert "editor has not read" in str(exc), exc
        assert stamp(ship=False)[0] == 1, "a revise verdict must not stamp"
        json.dump({"ship": True}, open(editor, "w"))
        os.utime(post, (os.path.getmtime(editor) + 5,) * 2)
        assert editor_stamp(post, ledger, editor, claims)[0] == 1, "a post rewritten after the verdict must not stamp"
        os.utime(post, (os.path.getmtime(editor) - 5,) * 2)
        assert stamp()[0] == 0
        open(claims, "w").write('{"claims": [{"id": "c17", "requires": ["new"]}]}')
        try:
            rec_(card, post, ledger)
            raise AssertionError("a claims edit after the editor's read was accepted")
        except ValueError:
            pass
        open(claims, "w").write('{"claims": [{"id": "c17"}]}')
        # 12-26 (editor-stamp-verbatim-fix): the editor's own word-for-word fix is applied and stamped
        open(post, "w").write("82 percent say yes. It would recover costs.\n#Alaska")
        json.dump({"ship": True, "findings": [{"line": "It would recover costs.", "claim": "c17", "risk": "verb",
                                               "fix": "It can recover costs."}, {"line": "x", "risk": "advice"}]},
                  open(editor, "w"))
        os.utime(post, (os.path.getmtime(editor) - 5,) * 2)
        code, msg = editor_stamp(post, ledger, editor, claims, apply_fixes=True)
        assert code == 0 and "1 verbatim fix" in msg, msg
        assert open(post).read() == "82 percent say yes. It can recover costs.\n#Alaska"
        assert editor_read(load(ledger), open(post).read(), claims), "the fixed text was not stamped"
        assert editor_stamp(post, ledger, editor, claims)[0] == 0, "a plain re-stamp of the fixed text refused"
        # a fix that contains its own line is never applied twice
        open(post, "w").write("82 percent say yes. It recovers costs.\n#Alaska")
        json.dump({"ship": True, "findings": [{"line": "costs.", "fix": "most costs."}]}, open(editor, "w"))
        os.utime(post, (os.path.getmtime(editor) - 5,) * 2)
        assert editor_stamp(post, ledger, editor, claims, apply_fixes=True)[0] == 0
        assert editor_stamp(post, ledger, editor, claims, apply_fixes=True)[0] == 0
        assert open(post).read() == "82 percent say yes. It recovers most costs.\n#Alaska", open(post).read()
        # a hand edit on top is still unread
        open(post, "w").write("82 percent say yes. It can recover most costs.\n#Alaska")
        os.utime(post, (os.path.getmtime(editor) + 5,) * 2)
        assert editor_stamp(post, ledger, editor, claims, apply_fixes=True)[0] == 1, "a hand edit was stamped"
        # a fix whose line is not quoted exactly is refused and post.txt is left alone
        open(post, "w").write("82 percent say yes. It would recover costs.\n#Alaska")
        json.dump({"ship": True, "findings": [{"line": "It will recover costs.", "fix": "It can recover costs."}]},
                  open(editor, "w"))
        os.utime(post, (os.path.getmtime(editor) - 5,) * 2)
        code, msg = editor_stamp(post, ledger, editor, claims, apply_fixes=True)
        assert code == 1 and "occurs 0 times" in msg, msg
        assert open(post).read() == "82 percent say yes. It would recover costs.\n#Alaska"
        os.remove(ledger)

        # the 10-11 shape: Hook is the weighted shortfall; hashtags a little low too
        d = rnd({hook: 7.5, tags: 8.0, pov: 8.0}, "v1")
        assert d["rounds"][-1]["target"] == hook, d["rounds"][-1]["target"]
        # the 12-03 double record: the same card on the same text is refused and the ledger is unchanged
        try:
            rec_(card, post, ledger)
            raise AssertionError("a duplicate round was recorded")
        except ValueError as exc:
            assert "identical to round 1" in str(exc), exc
        assert len(load(ledger)["rounds"]) == 1
        # the scorer hops to hashtags as "weakest", but Hook is still the biggest weighted shortfall: keep it
        d = rnd({hook: 7.6, tags: 7.4, pov: 8.0}, "v2")
        assert d["rounds"][-1]["target"] == hook
        # Hook stalls twice: move on to the next largest weighted shortfall
        d = rnd({hook: 7.6, tags: 7.4, pov: 8.0}, "v3")
        d = rnd({hook: 7.5, tags: 7.4, pov: 8.0}, "v4")
        assert d["rounds"][-1]["target"] != hook, d["rounds"][-1]["target"]
        code, msg = decide(d, thr, cap, weights)
        assert code == 0 and msg.startswith("STOP"), msg
        best = max(d["rounds"], key=lambda r: r["total"])
        assert f"round {d['rounds'].index(best) + 1}" in msg
        # the owner's cap is three rounds (December 10th, 2026: "three rounds. Ever.")
        assert cap == 3, cap
        os.remove(ledger)
        d = rnd({hook: 7.5}, "r1")
        d = rnd({hook: 7.8}, "r2")
        code, msg = decide(d, thr, cap, weights)
        assert code == 3 and "GO" in msg, msg
        d = rnd({hook: 7.9}, "r3")
        code, msg = decide(d, thr, cap, weights)
        assert code == 0 and msg.startswith("STOP at the cap") and "round 3" in msg, msg
        # 12-16: a round that does not beat the best clean round stops the loop and ships the best
        os.remove(ledger)
        d = rnd({hook: 7.8}, "f1")
        d = rnd({hook: 7.8, tags: 8.5}, "f2")
        code, msg = decide(d, thr, cap, weights)
        assert code == 0 and "flat round" in msg and "round 1" in msg, msg
        assert verify(card, ledger, post=post, claims=claims)[0] == 0, verify(card, ledger, post=post, claims=claims)
        # a clean round after hard-failed ones is not flat
        os.remove(ledger)
        d = rnd({hook: 9.0}, "x1", hard=["colon"])
        d = rnd({hook: 7.6}, "x2")
        assert decide(d, thr, cap, weights)[0] == 3
        # a hard fail is never capped
        os.remove(ledger)
        for i in range(cap):
            d = rnd({hook: 9.0}, f"h{i}", hard=["first person"])
        code, msg = decide(d, thr, cap, weights)
        assert code == 1 and "HARD FAIL" in msg
        # a passing round ships
        os.remove(ledger)
        d = rnd({}, "ok")
        assert decide(d, thr, cap, weights)[0] == 0
        # verify: the final card must be a recorded round, and a below-bar card needs the full cap
        assert verify(card, ledger, post=post, claims=claims)[0] == 0, verify(card, ledger, post=post, claims=claims)
        open(post, "a").write(" edited after the cap")
        code, msg = verify(card, ledger, post=post, claims=claims)
        assert code == 1 and "final post.txt" in msg, msg
        os.remove(ledger)
        rnd({hook: 8.0}, "low")
        code, msg = verify(card, ledger, post=post, claims=claims)
        assert code == 1 and "below the" in msg, msg
        score({hook: 8.1})
        code, msg = verify(card, ledger, post=post, claims=claims)
        assert code == 1 and "not any round" in msg, msg
        assert verify(os.path.join(tmp, "absent.json"), ledger, post=post, claims=claims)[0] == 0
        print("caption_rounds self-test: PASS (target = largest weighted shortfall, held until it stalls twice; "
              f"STOP at the rubric's {cap} cycles or on a flat round with the best clean round; hard fails never capped; "
              "a duplicate card on unchanged text refused; no round on text the editor has not read; brief names the Hook pattern, the take rule, the shipped cards' lowest criteria and the not-in-force tense rule on a bid; verify refuses an unrecorded final card)")
        return 0
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def main():
    if "--self-test" in sys.argv:
        return _self_test()
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("action", choices=["record", "status", "brief", "verify", "editor-stamp"])
    ap.add_argument("--card")
    ap.add_argument("--apply-fixes", action="store_true",
                    help="editor-stamp: apply each finding's verbatim fix to the post.txt the editor read, then stamp")
    a = ap.parse_args()
    try:
        if a.action == "brief":
            return brief()
        if a.action == "editor-stamp":
            code, msg = editor_stamp(apply_fixes=a.apply_fixes)
            print(msg)
            return code
        if a.action == "verify":
            code, msg = verify(a.card or CARD)
            print(msg)
            return code
        if a.action == "record":
            if not a.card:
                ap.error("record needs --card <scorer JSON>")
            record(a.card)
        return status()
    except (OSError, ValueError, KeyError) as exc:
        print(f"caption_rounds: {exc}")
        return 1


if __name__ == "__main__":
    sys.exit(main())
