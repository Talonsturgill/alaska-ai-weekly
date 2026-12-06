#!/usr/bin/env python3
"""One caption gate for every Alaska AI post (owner, December 6th, 2026).

"If I have rules and I give them to you and you put them in your notes and in your
instructions, then why would you not put them in the code?" The owner caught a LinkedIn post
ending in a "Source." line and one-line LinkedIn captions on the same day. So the owner's
caption rules live here, in code, and every Alaska publish path runs this before anything
reaches Upload-Post:

- scripts/upload_post_rest.py build() in both Alaska repos (deck, film, Reels, agency stories,
  weekly roundup, velocity lane, X series), through review_fields()
- one-off posts made through the Upload-Post tools, through
  /mnt/project-files/tools/caption_guard.py, which loads this file
- scripts/caption_audit.py, which reads every live and scheduled post back after a run and
  fixes the ones that break a rule

The gate never passes a broken caption silently. It rewrites what it can rewrite safely and
returns every rewrite as a fix, and it blocks what only a writer can fix (a thin LinkedIn
post, a headline posted as the body, a link inside a sentence, a disclosure of how the work
gets done).

The rules, all the owner's own:
1. Sources never go in post text. A "Source." or "Sources:" line is removed. On LinkedIn it
   moves to the first comment, which is where the owner put sources (December 6th, 2026).
2. No em dash, en dash, semicolon or colon in post text. A time is "8 a.m.", never "8:00".
3. LinkedIn gets a full post, never a headline or the X copy. Its first 250 characters read
   as one paragraph, so the text above the fold has no line break.
4. No "follow for an AI story every day" lines (December 3rd, 2026).
5. The brand never says or hints how big the newsroom is or how the work gets done, never
   plays itself down and never uses slang (voice_mode.problems, December 5th and 6th, 2026).
6. No link or domain in the post body. Links ride the first comment, a reply or a button.
7. Never the word "pattern", never "it's not X, it's Y". No question hook, so the post never
   opens with a question and never asks "thoughts?" or "agree?". A real question about the
   story at the end is fine.
8. The field each platform shows as the post (effective_body_field) is the one held to the
   full-post rules. One-off photo posts made through the Upload-Post tools take their LinkedIn,
   Facebook and Telegram body from `description` (December 6th, 2026); caption_guard.py checks
   that for them.

This file must stay identical in Talonsturgill/alaskaaicarousels,
Talonsturgill/alaska-ai-weekly and /mnt/project-files/tools/caption_gate.py.
Self-test: python3 scripts/caption_gate.py --self-test
"""
import json
import re
import sys

LINKEDIN_MIN = 400          # a full LinkedIn post, never a headline (Dec 6 floor, caption_guard)
LINKEDIN_FOLD = 250         # the first 250 characters read as one paragraph
# A full post, never a headline (the one-line LinkedIn and Facebook captions of December 6th,
# 2026). Other platforms keep the length rules of their own contracts in upload_post_rest.py.
FLOORS = {'linkedin': LINKEDIN_MIN, 'facebook': 150}
NO_FLOOR = {'x', 'pinterest', 'youtube'}

# Text the gate never rewrites: a LinkedIn mention ("@[Name](urn:li:organization:123)"),
# Telegram HTML markup and entities ("<a href=...>", "&amp;"), and the music credit lines the
# CC BY licence requires (the MacLeod credit stays on every platform, owner December 3rd, 2026).
MENTION = re.compile(r'@\[[^\]\n]+\]\(urn:li:[a-zA-Z]+:[0-9]+\)'
                     r'|</?[a-zA-Z][^<>\n]*>|&(?:[a-zA-Z]+|#[0-9]+);'
                     r'|^[^\n]*(?:incompetech\.com|creativecommons\.org|Kevin MacLeod|'
                     r'Licensed under CC BY)[^\n]*$', re.M)
# Platforms where a link in the text is normal and works: a YouTube description, a Telegram
# post, a Pinterest pin (which also has its own link field).
LINK_OK = {'youtube', 'telegram', 'pinterest'}
URL = re.compile(
    r'(?:\b[a-z][a-z0-9+.-]*://\S+|\bwww\.\S+|(?<![\w@-])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+'
    r'(?:com|org|net|gov|edu|us|io|ai|co|news|info|biz|app|dev|tv|me|ly)(?:/\S*)?(?![\w-]))', re.I)
URL_ONLY_LINE = re.compile(r'^[ \t]*(?:' + URL.pattern + r')[ \t]*$', re.I | re.M)
SOURCE_WORDS = (r'(?:sources?|via|credits?|citations?|references?|read more|'
                r'read the full story|full story)')
# A line that is only an attribution: "Source. Alston & Bird, December 1, 2026",
# "Sources: AP, ADN", "Via. ADN", "(Source: USGS)". Short lines only, so a sentence that
# starts "Sources say" or "Via Starlink, villages" stays.
SOURCE_LINE = re.compile(
    r'^[ \t]*[(\[]?[ \t]*(?:' + SOURCE_WORDS + r'[ \t]*[.:|\-\u2013\u2014,]'
    r'[^\n]{0,160}'
    r'|sources?[ \t]+(?-i:[A-Z])[^\n]{0,160}(?<![.!?]))$', re.I | re.M)
SOURCE_TAIL = re.compile(r'[ \t]*\((?:' + SOURCE_WORDS + r')[ \t]*[.:\-–—][^)\n]*\)', re.I)
_FOLLOW = r'follow\b(?:[ \t]+(?:us|@\S+|alaska[ .]?ai\S*))?[ \t]+(?:for|along)\b'
FOLLOW_LINE = re.compile(r'^[ \t]*' + _FOLLOW + r'[^\n]*\n?', re.I | re.M)
FOLLOW_SENTENCE = re.compile(r'(?<=[.!?])[ \t]+' + _FOLLOW + r'[^.!?\n]*[.!?]?', re.I)
BAIT = re.compile(r'(?:^|[.!?\n]\s*)(?:thoughts|agree|what do you think|who agrees)\s*\?', re.I)
CLOCK = re.compile(r'\b(\d{1,2}):(\d{2})(?:[ \t]*([ap])\.?[ \t]?m\b\.?)?', re.I)
NOT_THIS_THAT = re.compile(
    r"\b(?:it|this|that)(?:['’]s| is)\s+not\b[^.!?\n]*?[,;]\s*(?:it|this|that)(?:['’]s| is)\b", re.I)


class Result:
    def __init__(self, text, fixes, blocks, sources):
        self.text, self.fixes, self.blocks, self.sources = text, fixes, blocks, sources

    @property
    def ok(self):
        return not self.blocks

    def as_dict(self):
        return {'text': self.text, 'fixes': self.fixes, 'blocks': self.blocks,
                'sources': self.sources}


def _mask(text, urls=False):
    """Hide what punctuation rules never touch: LinkedIn mentions, HTML, music credits and,
    with urls=True, links (a link's own colon or dash is not punctuation in the sentence)."""
    saved = []

    def keep(match):
        saved.append(match.group(0))
        return '\u0000%d\u0000' % (len(saved) - 1)
    text = MENTION.sub(keep, text)
    if urls:
        text = URL.sub(keep, text)
    return text, saved


def _unmask(text, saved):
    return re.sub('\u0000(\\d+)\u0000', lambda m: saved[int(m.group(1))], text)


def _cap_next(text, start):
    """Capitalize the first letter at or after start, if it starts a word."""
    match = re.compile(r'[ \t]*([a-z])').match(text, start)
    if not match:
        return text
    i = match.start(1)
    return text[:i] + text[i].upper() + text[i + 1:]


def _tidy(text):
    text = re.sub(r'[ \t]+\n', '\n', text)
    text = re.sub(r'\n{3,}', '\n\n', text)
    return text.strip()


def fix_punctuation(text):
    """Rewrite em dashes, en dashes, semicolons and colons. Returns (text, fixes)."""
    fixes = []
    masked, saved = _mask(text, urls=True)
    out = masked

    def clock(match):
        hour, minute, half = match.group(1), match.group(2), match.group(3)
        when = hour if minute == '00' else hour + '.' + minute
        return when + ((' ' + half.lower() + '.m.') if half else '')
    new = CLOCK.sub(clock, out)
    if new != out:
        fixes.append('wrote a clock time without a colon')
        out = new
    new = re.sub(r'(\d)[ \t]*[–—][ \t]*(\d)', r'\1 to \2', out)
    if new != out:
        fixes.append('wrote a number range with "to" in place of a dash')
        out = new
    if re.search('[–—]', out):
        out = re.sub(r'[ \t]*[–—]+[ \t]*(?=\n|$)', '', out)
        out = re.sub(r'(?m)^[ \t]*[–—]+[ \t]*', '', out)
        out = re.sub(r'[ \t]*[–—]+[ \t]*', ', ', out)
        out = re.sub(r',[ \t]*([,.!?])', r'\1', out)
        fixes.append('replaced an em or en dash with a comma')
    if ';' in out:
        parts = out.split(';')
        out = parts[0]
        for part in parts[1:]:
            out = out.rstrip() + '.'
            out = _cap_next(out + part, len(out))
        fixes.append('replaced a semicolon with a period')
    if ':' in out:
        pieces = re.split(r'(:)', out)
        rebuilt = ''
        for i, piece in enumerate(pieces):
            if piece != ':':
                rebuilt += piece
                continue
            after = pieces[i + 1] if i + 1 < len(pieces) else ''
            if re.match(r'[ \t]*(?:\n|$)', after):
                rebuilt = rebuilt.rstrip()            # "calls for:" before a list
            elif re.match(r'[ \t]*[A-Z"“\']', after):
                rebuilt = rebuilt.rstrip() + '.'
            else:
                rebuilt = rebuilt.rstrip() + ','
        out = rebuilt
        fixes.append('replaced a colon')
    return _unmask(out, saved), fixes


def strip_sources(text):
    """Remove source lines and parenthetical sources. Returns (text, removed lines)."""
    removed = []

    def take(match):
        removed.append(match.group(0).strip())
        return ''
    text = SOURCE_LINE.sub(take, text)
    text = SOURCE_TAIL.sub(take, text)
    return text, [r.strip('()[] \t') for r in removed if r.strip('()[] \t')]


def strip_follow(text):
    cleaned = FOLLOW_SENTENCE.sub('', FOLLOW_LINE.sub('', text))
    return cleaned, cleaned != text


def fold_first_paragraph(text):
    """Join opening paragraphs until the first one runs past the LinkedIn fold."""
    paragraphs = re.split(r'\n[ \t]*\n', text)
    lines = paragraphs[0].split('\n')
    first, rest = lines[0], lines[1:] + paragraphs[1:]
    joined = False
    while len(first) < LINKEDIN_FOLD and rest:
        nxt = rest.pop(0).strip()
        if not nxt:
            continue
        if re.match(r'^(?:[•\-*]|\d+[.)])\s', nxt) or nxt.startswith('#'):
            rest.insert(0, nxt)                        # a list or the hashtags stay put
            break
        if not re.search(r'[.!?"”)]$', first):
            first += '.'
        first += ' ' + nxt
        joined = True
    if not joined:
        return text, False
    return '\n\n'.join([first] + [p for p in rest if p.strip()]), True


def _voice_problems(text, label):
    try:
        import voice_mode
    except ImportError:                                    # pragma: no cover
        return []
    return voice_mode.problems(text, label)


def review(platform, text, *, kind=None, placement='feed', headline=None, x_text=None,
           field='body', allow_short=False, rewrite=True):
    """Check one caption for one platform. Returns a Result with the rewritten text.

    rewrite=False is the publish-time mode: a dash, semicolon or colon is refused, so the
    writer rewrites the sentence (a dry run surfaces it before anything posts). Moving a source
    line or a bare link, dropping a follow line and joining the LinkedIn opening still happen,
    because those rewrites are exact. rewrite=True is the audit mode for a post already live.
    """
    fixes, blocks, sources = [], [], []
    if not isinstance(text, str):
        return Result(text, fixes, [field + ' must be text'], sources)
    out = text.replace('\r\n', '\n')

    out, removed = strip_sources(out)
    if removed:
        sources += removed
        fixes.append('moved the source line out of the post text')
    out, followed = strip_follow(out)
    if followed:
        fixes.append('removed a follow-for line')
    urls = URL_ONLY_LINE.findall(out)
    if urls and platform not in LINK_OK:
        out = URL_ONLY_LINE.sub('', out)
        sources += [u.strip() for u in urls]
        fixes.append('moved a bare link out of the post text')
    fixed, punct = fix_punctuation(out)
    if rewrite:
        fixes += punct
        out = fixed
    else:
        blocks += ['%s on %s %s' % (field, platform, p.replace('replaced', 'has').replace(
            'wrote a clock time without a colon', 'writes a clock time with a colon').replace(
            'wrote a number range with "to" in place of a dash', 'has a dash in a number range').replace(
            ' with a comma', '').replace(' with a period', '')) for p in punct]
    out = _tidy(out)

    story = placement == 'story'
    if platform == 'linkedin' and not story and field != 'youtube_title':
        out, folded = fold_first_paragraph(out)
        if folded:
            fixes.append('joined the opening lines so the first 250 characters read as one paragraph')

    masked, _ = _mask(out)
    if platform not in LINK_OK and URL.search(masked):
        blocks.append('Alaska social post body must be link-free (%s on %s has a link or domain '
                      'inside the text)' % (field, platform))
    if re.search(r'\bpattern', out, re.I):
        blocks.append('%s on %s uses the word pattern' % (field, platform))
    if NOT_THIS_THAT.search(out):
        blocks.append('%s on %s uses the "it is not X, it is Y" construction' % (field, platform))
    if not allow_short:
        plain = re.sub(r'<[^<>\n]*>', '', out).strip()
        opening = re.split(r'(?<=[.!?])\s|\n', plain, maxsplit=1)[0].strip().strip('"\u201c\u201d')
        if opening.endswith('?'):
            blocks.append('%s on %s opens with a question hook' % (field, platform))
    if BAIT.search(out):
        blocks.append('%s on %s asks for engagement ("thoughts?" or "agree?")' % (field, platform))
    blocks += _voice_problems(out, '%s on %s' % (field, platform))

    if not story and not allow_short and platform not in NO_FLOOR:
        floor = FLOORS.get(platform, 0)
        body = out.strip()
        if len(body) < floor:
            blocks.append('%s on %s is %d characters, a full post needs %d'
                          % (field, platform, len(body), floor))
        for other, name in ((headline, 'the headline'), (x_text, 'the X post')):
            if other and body and body == _tidy(str(other)):
                blocks.append('%s on %s is just %s' % (field, platform, name))
    return Result(out, fixes, blocks, sources)


# Upload-Post REST fields that carry post text.
BODY_FIELDS = ('title', 'description', 'linkedin_description', 'facebook_description',
               'instagram_description', 'instagram_title', 'telegram_title',
               'tiktok_description', 'youtube_description', 'youtube_title',
               'pinterest_description')


def effective_body_field(platform, kind, fields):
    """Which field Upload-Post shows as the post on this platform (its upload docs, and what
    the December 6th, 2026 Texas posts showed for photo posts on LinkedIn and Facebook)."""
    order = {
        'linkedin': ('linkedin_description', 'description', 'title'),
        'facebook': ('facebook_description', 'description', 'title'),
        'instagram': ('instagram_description', 'instagram_title', 'description', 'title'),
        'telegram': ('telegram_title', 'title'),
        'youtube': ('youtube_description',),
        'pinterest': ('pinterest_description', 'description', 'title'),
    }.get(platform, ('title',))
    for key in order:
        if isinstance(fields.get(key), str) and fields[key].strip():
            return key
    return order[0]


def review_fields(platform, kind, placement, fields, comment_key=None, rewrite=False):
    """Gate every text field of one upload. Returns (fields, fixes, blocks).

    The body field is held to the full-post rules. Other text fields (a short title on a
    platform that shows the description) get every rule but the length floor. Sources and
    bare links removed from LinkedIn text move to the first comment named by comment_key
    (a Facebook feed post's sources move to its first comment too).
    """
    fields = dict(fields)
    fixes, blocks, moved = [], [], []
    body_key = effective_body_field(platform, kind, fields)
    headline = fields.get('title') if body_key != 'title' else None
    for key in BODY_FIELDS:
        if key not in fields:
            continue
        result = review(platform, fields[key], kind=kind, placement=placement,
                        headline=headline if key == body_key else None, field=key,
                        allow_short=key != body_key, rewrite=rewrite)
        if result.text != fields[key]:
            fields[key] = result.text
        fixes += ['%s: %s' % (key, f) for f in result.fixes]
        blocks += result.blocks
        moved += result.sources
    if moved and platform in ('linkedin', 'facebook') and comment_key:
        comment = fields.get(comment_key, '')
        add = [m for m in dict.fromkeys(moved) if m not in comment]
        if add:
            fields[comment_key] = (comment.rstrip() + '\n\n' if comment.strip() else '') + '\n'.join(add)
            fixes.append('%s: carries the source now' % comment_key)
    return fields, fixes, blocks


def self_test():
    governors = ('Nine incoming governors support pausing new data center development, and '
                 "Alaska's governor-elect is one of them. A December 1 Alston & Bird advisory names "
                 'nine states. Analysts it cites estimate those pledges could affect as much as 45 '
                 'percent of the planned US data center pipeline.\n\nIn Alaska, Governor-elect '
                 'Jonathan Kreiss-Tomkins takes office December 7.\n\nFor developers the 2027 '
                 'session is where the terms get set.\n\nSource. Alston & Bird, December 1, 2026'
                 '\n\nhttps://alaskaaihq.com')
    r = review('linkedin', governors, kind='photos')
    assert 'Source' not in r.text and 'alaskaaihq' not in r.text, r.text
    assert r.sources == ['Source. Alston & Bird, December 1, 2026', 'https://alaskaaihq.com'], r.sources
    assert r.ok, r.blocks

    r = review('linkedin', "Alaska's next governor takes office Monday", kind='photos')
    assert not r.ok and 'full post needs 400' in r.blocks[0], r.blocks

    r = review('x', 'The board meets at 4:00 p.m. Wednesday — and votes; nothing is set: yet.')
    assert r.text == 'The board meets at 4 p.m. Wednesday, and votes. Nothing is set, yet.', r.text

    r = review('instagram', 'Bills rose 18–22% from 2028 to 2030.')
    assert '18 to 22%' in r.text, r.text

    mention = '@[Alaska Department of Fish and Game](urn:li:organization:3202456) counted caribou.'
    r = review('linkedin', mention + ' ' + 'x' * 400, kind='video')
    assert mention in r.text, r.text

    r = review('linkedin', 'Three months, and no one aboard.\nMonths on station is the advance.\n\n'
               + 'Saildrone launched its Voyager from Dutch Harbor. ' * 8, kind='video')
    assert r.text.startswith('Three months, and no one aboard. Months on station is the advance. '
                             'Saildrone'), r.text[:200]

    r = review('facebook', 'A full post about the Fairbanks pause. ' * 6
               + '\n\nFollow for a new Alaska AI story every day.')
    assert 'Follow' not in r.text and r.ok, r.text

    r = review('instagram', 'Read it at alaskaaihq.com/archive today. ' * 5)
    assert not r.ok, r.blocks

    r = review('linkedin', 'His platform calls for:\n\n• A ban on deepfakes\n• Disclosure', field='t',
               allow_short=True)
    assert 'calls for\n' in r.text, r.text

    fields, fixes, blocks = review_fields(
        'linkedin', 'photos', 'feed',
        {'title': 'Headline', 'description': governors, 'first_comment': 'https://alaskaaihq.com/x/'},
        comment_key='first_comment')
    assert not blocks and 'Alston' in fields['first_comment'], (blocks, fields)

    fields, fixes, blocks = review_fields('facebook', 'photos', 'feed', {'title': 'Only a headline here'})
    assert any('full post needs 150' in b for b in blocks), blocks
    fields, fixes, blocks = review_fields('linkedin', 'photos', 'feed',
                                          {'title': 'Headline', 'description': 'Headline'})
    assert any('just the headline' in b for b in blocks), blocks

    r = review('instagram', 'Sources say the board will vote. ' * 6)
    assert r.text.startswith('Sources say'), r.text
    tg = '<b>Headline</b>\n\nAlston &amp; Bird says so. ' + ' '.join(['More.'] * 30) + '\n\n<a href="https://alaskaaihq.com">alaskaaihq.com</a>'
    r = review('telegram', tg, kind='photos')
    assert r.text == tg and r.ok, (r.fixes, r.blocks)
    credit = (' '.join(['A full description of the film.'] * 6) + '\n\nMusic "Thinking Music" by Kevin MacLeod '
              '(incompetech.com)\nLicensed under CC BY 4.0 creativecommons.org/licenses/by/4.0')
    r = review('instagram', credit, kind='video')
    assert r.text == credit and r.ok, (r.fixes, r.blocks)
    r = review('facebook', 'Would you trust AI on the Slope? ' + 'A full post about the panel. ' * 6)
    assert any('question hook' in b for b in r.blocks), r.blocks
    r = review('facebook', 'A full post about the panel. ' * 6 + 'Would you trust AI on the Slope?')
    assert r.ok, r.blocks
    r = review('facebook', 'A full post about the panel. ' * 6 + 'Thoughts?')
    assert any('engagement' in b for b in r.blocks), r.blocks
    r = review('youtube', 'The full board record is at https://alaskaaihq.com/archive/ today. ' * 3,
               rewrite=False)
    assert r.ok, r.blocks
    print('caption_gate self-test OK')


def main(argv):
    if argv[1:2] == ['--self-test']:
        self_test()
        return 0
    if len(argv) < 3:
        print('usage: caption_gate.py PLATFORM FILE|- [kind] | --self-test', file=sys.stderr)
        return 2
    text = sys.stdin.read() if argv[2] == '-' else open(argv[2]).read()
    result = review(argv[1], text, kind=argv[3] if len(argv) > 3 else None)
    print(json.dumps(result.as_dict(), indent=2))
    return 0 if result.ok else 1


if __name__ == '__main__':
    sys.exit(main(sys.argv))
