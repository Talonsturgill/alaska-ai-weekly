#!/usr/bin/env python3
"""Tag the organizations a LinkedIn post names, from a verified registry only.

Owner, November 30th, 2026: tag the agencies, organizations and companies an Alaska AI
post names, through their LinkedIn company Pages, so the post reaches their followers.
LinkedIn links a company mention only when the text is the Page's exact name, so every
entry in config/linkedin_org_mentions.json was resolved through Upload-Post and carries
that exact name and organization URN. Nothing is looked up at run time and nothing is
guessed: a name that is not in the registry stays plain text.

Rules:
- Only the LinkedIn post text. Never X, Facebook, Instagram, TikTok, YouTube or a comment.
- Each organization is tagged once, at its first mention that reads naturally as the Page's
  exact name, by its longest matching alias. Hashtags are never tagged.
- At most MAX_MENTIONS tags a post, in order of appearance.
- Never this brand's own Page. People are never tagged (Upload-Post cannot resolve them).

Usage:
  python3 scripts/linkedin_mentions.py --text-file caption.txt [--out tagged.txt] [--report report.json]
  python3 scripts/linkedin_mentions.py --check-text-file tagged.txt
"""
import argparse
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
REGISTRY = ROOT / 'config' / 'linkedin_org_mentions.json'
OWN_ORGANIZATION = '117084989'
MAX_MENTIONS = 5
MENTION = re.compile(r'@\[([^\[\]\n]+)\]\((urn:li:[a-zA-Z]+:[0-9]+)\)')
# Copy rules for anything published under the owner's name apply to the visible name too.
FORBIDDEN_IN_NAME = re.compile(r'[:;—–\[\]\n]|https?|www\.', re.I)
WORD = r'[0-9A-Za-zÀ-ɏ]'


def load(path=REGISTRY):
    data = json.loads(Path(path).read_text())
    entries = data['organizations']
    seen_alias, seen_urn = {}, set()
    for entry in entries:
        name, urn = entry['name'], entry['urn']
        if not re.fullmatch(r'urn:li:organization:[0-9]+', urn):
            raise ValueError('registry URN must be an organization: ' + urn)
        if urn.rsplit(':', 1)[1] == OWN_ORGANIZATION:
            raise ValueError('registry must not contain this brand\'s own Page')
        if urn in seen_urn:
            raise ValueError('duplicate registry URN: ' + urn)
        seen_urn.add(urn)
        if not name.strip() or FORBIDDEN_IN_NAME.search(name):
            raise ValueError('registry name breaks the copy rules: ' + name)
        aliases = entry['aliases']
        if not aliases or not all(isinstance(a, str) and a.strip() == a and len(a) >= 3 for a in aliases):
            raise ValueError('registry aliases must be trimmed strings of 3 or more characters: ' + name)
        for alias in aliases:
            if alias in seen_alias:
                raise ValueError('alias "%s" is claimed by two organizations' % alias)
            seen_alias[alias] = urn
    return entries


def mention(entry):
    return '@[%s](%s)' % (entry['name'], entry['urn'])


def reads_naturally(text, start, end, entry):
    """A tag shows the Page's exact name in place of the words it replaces. Skip any spot
    where that would read badly: a hashtag (excluded by the pattern), a possessive whose
    longer name ends in s or a bracket ("Resources's"), or a doubled "Alaska" ("Alaska's
    Alaska Department ..."). The same organization can still be tagged at a later mention."""
    name, alias = entry['name'], text[start:end]
    if name == alias:
        return True
    after = text[end:end + 2]
    if after[:1] in ("'", '\u2019') and name[-1] in 'sS)':
        return False
    before = text[max(0, start - 10):start]
    if name.startswith('Alaska') and re.search(r'Alaska(?:\'s|\u2019s)?\s$', before):
        return False
    return True


def tag(text, entries=None, limit=MAX_MENTIONS):
    """Return (tagged_text, tagged_entries). Leaves existing mentions alone."""
    entries = load() if entries is None else entries
    taken = [m.span() for m in MENTION.finditer(text)]
    already = {m.group(2) for m in MENTION.finditer(text)}
    occurrences = []
    for entry in entries:
        if entry['urn'] in already:
            continue
        for alias in entry['aliases']:
            pattern = re.compile(r'(?<!%s)(?<![-@#/])%s(?!%s)(?![-/])' % (WORD, re.escape(alias), WORD))
            occurrences += [(m.start(), m.end(), entry) for m in pattern.finditer(text)]
    # "University of Alaska" inside "University of Alaska Anchorage" names the longer one,
    # even where the longer one was already tagged earlier, so it is never a candidate.
    occurrences = [c for c in occurrences
                   if not any(o[0] <= c[0] and c[1] <= o[1] and (o[1] - o[0]) > (c[1] - c[0])
                              for o in occurrences)]
    occurrences = [c for c in occurrences if reads_naturally(text, *c)]
    # Earliest occurrence first; at one position the longest alias wins.
    occurrences.sort(key=lambda c: (c[0], -(c[1] - c[0])))
    chosen, used = [], set()
    for start, end, entry in occurrences:
        if len(chosen) + len(already) >= limit:
            break
        if entry['urn'] in used:
            continue
        spans = taken + [(s, e) for s, e, _ in chosen]
        if any(s < end and start < e for s, e in spans):
            continue
        chosen.append((start, end, entry))
        used.add(entry['urn'])
    out = text
    for start, end, entry in sorted(chosen, key=lambda c: c[0], reverse=True):
        out = out[:start] + mention(entry) + out[end:]
    return out, [entry for _, _, entry in sorted(chosen, key=lambda c: c[0])]


def problems(text, entries=None):
    """Mentions a LinkedIn post may carry: registry organizations only, exact names, once each."""
    entries = load() if entries is None else entries
    by_urn = {e['urn']: e for e in entries}
    found = MENTION.findall(text)
    issues = []
    if len(found) > MAX_MENTIONS:
        issues.append('more than %d mentions' % MAX_MENTIONS)
    urns = [urn for _, urn in found]
    if len(set(urns)) != len(urns):
        issues.append('an organization is mentioned twice')
    for name, urn in found:
        if not urn.startswith('urn:li:organization:'):
            issues.append('only organizations may be mentioned: ' + urn)
        elif urn not in by_urn:
            issues.append('organization is not in the verified registry: ' + urn)
        elif by_urn[urn]['name'] != name:
            issues.append('mention name must be the exact Page name for ' + urn)
    if re.search(r'@\[|\]\(urn:', MENTION.sub('', text)):
        issues.append('malformed mention')
    return issues


def visible(text):
    """The text a reader sees: each mention shows as the Page name."""
    return MENTION.sub(lambda m: m.group(1), text)


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--text-file')
    group.add_argument('--check-text-file')
    parser.add_argument('--out')
    parser.add_argument('--report')
    args = parser.parse_args()
    entries = load()
    if args.check_text_file:
        issues = problems(Path(args.check_text_file).read_text(), entries)
        print(json.dumps({'ok': not issues, 'problems': issues}))
        return 0 if not issues else 2
    text = Path(args.text_file).read_text()
    tagged, used = tag(text, entries)
    issues = problems(tagged, entries)
    if issues:
        print(json.dumps({'ok': False, 'problems': issues}))
        return 2
    report = {'ok': True, 'tagged': [{'name': e['name'], 'urn': e['urn']} for e in used],
              'visible_text_changed': visible(tagged) != text}
    if args.out:
        Path(args.out).write_text(tagged)
    else:
        sys.stdout.write(tagged)
    if args.report:
        Path(args.report).write_text(json.dumps(report, indent=2) + '\n')
    else:
        print(json.dumps(report), file=sys.stderr)
    return 0


if __name__ == '__main__':
    sys.exit(main())
