#!/usr/bin/env python3
"""voice_mode.py, the Alaska AI voice mode (owner, December 6th, 2026).

The owner switched on a voice that talks straight to the reader with confidence, on about one
post in five, plus a comment playbook for people who come at us sideways. His notes, which this
file enforces:

- It never plays the brand down and never says or hints how big the team is or how the work
  gets done ("we would never say that publicly"). That rule holds on EVERY public word, voice
  mode or not, so disclosure_problems() runs inside upload_post_rest.py on all Alaska copy.
- It is subtle. No slang, no left-field post ("I don't want you to come from like left field
  with some weird ass post trying to use like Gen Z slang").
- LinkedIn stays professional and never gets it. X is where it runs loosest. Pinterest stays
  plain like the rest of its treatment.

pick() is deterministic, so a re-fired run picks the same editions and nothing flips on retry.
"""
import argparse
import hashlib
import json
import re
import sys

RATE = 5  # about one post in five
VOICE_PLATFORMS = ('instagram', 'facebook', 'tiktok', 'youtube', 'threads', 'bluesky', 'telegram', 'x')
NEVER = ('linkedin', 'pinterest')
LOOSEST = 'x'

# First-person disclosure or self-minimizing. Written to match the brand describing ITSELF, so a
# news line like "one person was hurt" or "the state's AI agents" never trips it.
SELF = r"(?:we|we're|we are|us|this newsroom|this outlet|this account|this page|alaska ai|our team|our newsroom)"
DISCLOSURE = [
    re.compile(r"\bone[- ](?:man|guy|person|woman|human)[- ](?:army|band|newsroom|show|operation|shop|team|outlet)\b", re.I),
    re.compile(r"\b" + SELF + r"\b[^.!?\n]{0,40}\b(?:just|only|a single|one)\s+(?:man|guy|person|woman|human|dude)\b", re.I),
    re.compile(r"\b(?:our|my)\s+(?:ai\s+)?(?:agents?|bots?|robots?)\b", re.I),
    re.compile(r"\b(?:pile|stack|bunch|army|team|swarm)\s+of\s+(?:ai\s+)?(?:agents|bots)\b", re.I),
    re.compile(r"\b(?:this (?:post|story|video|caption|deck|reel|account|page)|" + SELF + r")\b[^.!?\n]{0,30}\b(?:run|written|made|built|produced|powered)\s+(?:entirely\s+|mostly\s+|all\s+)?by\s+(?:ai|agents|bots|software|robots|a bot|an ai|claude|chatgpt)\b", re.I),
    re.compile(r"\b(?:ai|automated|robot|bot)[- ](?:run\s+)?newsroom\b", re.I),
    re.compile(r"\b" + SELF + r"\b[^.!?\n]{0,30}\b(?:small|tiny|solo|little|one-person|scrappy)\s+(?:team|shop|outlet|newsroom|operation|crew|account)\b", re.I),
    re.compile(r"\b(?:i am|i'm|we are|we're)\s+(?:just\s+)?(?:an?\s+)?(?:ai|bot|robot|algorithm)\b", re.I),
]
# Unmistakable slang only. Ordinary words that slang borrows (bet, ate, mid, fire) are left out
# so a news caption is never failed for plain English.
SLANG = re.compile(
    r"\b(?:no cap|bussin|rizz|rizzler|it'?s giving|slay(?:ed|ing)?|lowkey|highkey|periodt|bestie|"
    r"delulu|skibidi|goated|sheesh|fr fr|on god|ong|finna|deadass|yeet|sus|npc energy|main character energy|"
    r"understood the assignment|vibe check|cheugy|gyatt|fanum)\b", re.I)


def pick(edition, somber=False):
    """Whether this edition goes out in the voice, and where. Somber stories never do."""
    digest = hashlib.sha256(('voice|' + str(edition)).encode()).hexdigest()
    on = (not somber) and int(digest[:8], 16) % RATE == 0
    return {'edition': edition, 'voice': on,
            'platforms': list(VOICE_PLATFORMS) if on else [],
            'loosest': LOOSEST if on else None, 'never': list(NEVER),
            'reason': 'somber story' if somber else ('picked, about 1 in %d' % RATE if on else 'standard voice')}


def disclosure_problems(text, label='copy'):
    """Holds on every public Alaska word. Never team size, never the setup, never self-minimizing."""
    if not isinstance(text, str):
        return []
    return ['%s says or hints how the newsroom is made or how big it is ("%s"); never say that publicly'
            % (label, m.group(0)) for rx in DISCLOSURE for m in [rx.search(text)] if m]


def slang_problems(text, label='copy'):
    if not isinstance(text, str):
        return []
    m = SLANG.search(text)
    return ['%s uses slang ("%s"); the voice stays subtle and plain' % (label, m.group(0))] if m else []


def problems(text, label='copy'):
    return disclosure_problems(text, label) + slang_problems(text, label)


def self_test():
    bad = ["Full disclosure this newsroom is one guy and a pile of AI agents.",
           "We're just one person doing this.", "Our agents read the filings so you don't have to.",
           "This post was written by AI, checked by nobody.", "Welcome to the AI newsroom.",
           "We are a tiny team up here.", "A one-man newsroom beating everyone.",
           "I'm an AI and proud of it.", "This bill is bussin no cap.", "Lowkey the biggest story today."]
    good = ["One person was hurt in the crash and troopers are investigating.",
            "The state's AI agents will answer myAlaska questions starting in March.",
            "We read every page of the Chugach filings so you don't have to.",
            "Alaska's sharpest read on AI. Stick around and you'll see why.",
            "The bet the state made on AI captioning paid off in Juneau.",
            "Mat-Su gave away about 6,800 acres of data center land at no cost. That's the post.",
            "A small team at UAF built the model.",
            "The outlet's footer says this article was written by AI from the linked sources."]
    fails = [t for t in bad if not problems(t)] + [t for t in good if problems(t)]
    picks = [pick('2026-12-%02d' % d)['voice'] for d in range(1, 31)] + \
            [pick('v-%d' % d)['voice'] for d in range(200)]
    share = sum(picks) / len(picks)
    assert pick('2026-12-06') == pick('2026-12-06'), 'pick must be deterministic'
    assert not pick('x', somber=True)['voice'], 'somber stories never get the voice'
    assert 'linkedin' not in pick('2026-12-01')['platforms']
    for t in fails:
        print('FAIL', t)
    print('pick share %.2f over %d editions' % (share, len(picks)))
    ok = not fails and 0.1 <= share <= 0.3
    print('voice_mode self-test', 'clean' if ok else 'FAILED')
    return 0 if ok else 1


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    sub = ap.add_subparsers(dest='cmd')
    p = sub.add_parser('pick')
    p.add_argument('--edition', required=True)
    p.add_argument('--somber', action='store_true', help='death, disaster or safety story')
    c = sub.add_parser('check')
    c.add_argument('--text')
    c.add_argument('--file', help='a text file, or a JSON file whose string values are all checked')
    ap.add_argument('--self-test', action='store_true')
    args = ap.parse_args()
    if args.self_test or args.cmd is None:
        return self_test()
    if args.cmd == 'pick':
        print(json.dumps(pick(args.edition, args.somber), indent=2))
        return 0
    texts = []
    if args.text:
        texts.append(('text', args.text))
    if args.file:
        raw = open(args.file, encoding='utf-8').read()
        try:
            data = json.loads(raw)
            stack = [('', data)]
            while stack:
                key, v = stack.pop()
                if isinstance(v, dict):
                    stack += [(key + '.' + k if key else k, x) for k, x in v.items()]
                elif isinstance(v, list):
                    stack += [('%s[%d]' % (key, i), x) for i, x in enumerate(v)]
                elif isinstance(v, str):
                    texts.append((key, v))
        except ValueError:
            texts.append((args.file, raw))
    found = [p for label, t in texts for p in problems(t, label)]
    for p in found:
        print('FAIL', p)
    print('voice check', 'FAIL' if found else 'clean')
    return 1 if found else 0


if __name__ == '__main__':
    sys.exit(main())
