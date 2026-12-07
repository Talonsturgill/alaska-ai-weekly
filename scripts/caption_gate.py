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
4. No "follow for an AI story every day" lines (December 3rd, 2026). At publish time the gate
   refuses one, so the writer that made it gets fixed (December 6th, 2026, after six Facebook
   film posts at 0 views were traced to a follow line). Follow us, follow for, follow along,
   subscribe for, hit follow, like and follow, and "a new Alaska AI story every day" all count.
   The read-back audit still strips one from a post already live.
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

9. Number first (owner, December 6th, 2026, from the view scorecard read that day: posts that
   open with a number score 1.40 against the account average, statements 0.34 and questions
   0.30). At publish time the post on Facebook, Instagram, TikTok, X, Threads, LinkedIn and
   Bluesky opens with a hard number from the story inside its first six words, the same head
   scripts/view_tracker.py reads to call a hook a number: a dollar amount, a count, a percent,
   a date or a measurement, in digits or spelled out ("Nine governors"). An opener that is a
   question, or starts with who, what, why, how, where or which, is refused there too.
   Pinterest titles stay keyword first, and YouTube and Telegram keep their own shape.
10. Short Instagram (same read: short Instagram captions score 6.68, long ones 0.54). At
   publish time an Instagram feed caption is at most 55 words, under the scorecard's 60 word
   short band, hashtags and the music licence credit not counted.
11. No unsourced brand claims (marketing brand-review legal flags). A caption never calls
   Alaska AI itself the best, the only, number one, the most trusted or better than anyone
   else. A superlative about the story's subject stays ("the first Voyager to cross the Arctic
   Circle"), and so does one quoted from or attributed to a source.
Rules 9 and 10 are publish-time rules (rewrite=False). The read-back audit (rewrite=True) never
holds a post published before them to them.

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
# A sentence that asks the reader to follow or subscribe, matched at the start of a sentence so a
# news sentence like "Crews follow the river every day" or "Follow-up hearings are weekly" stays.
FOLLOW_ASK = re.compile(
    r'[ \t]*[(\[\'"\u201c\u2018]?[ \t]*(?:'
    r'(?:hit|tap|smash|click|press)[ \t]+(?:the[ \t]+)?(?:follow|subscribe)\b'
    r'|(?:(?:like|share|save|comment)[ \t]*(?:,|and|&)?[ \t]*){1,3}(?:and[ \t]+)?(?:follow|subscribe)\b'
    r'|(?:follow|subscribe)[ \t]+(?:to[ \t]+)?(?:us|@\S+|alaska[ .]?ai)\b'
    r'|(?:follow|subscribe)(?:[ \t]+(?:this|our|the)[ \t]+(?:page|account|channel|feed))?'
    r'[ \t]+(?:for|along|to[ \t]+(?:get|see|catch|hear|stay|never|keep))\b'
    r'|(?:follow|subscribe)[ \t]+[^.!?\n]{0,60}?\b(?:every[ \t]+(?:day|week|morning|night)|daily|weekly'
    r'|each[ \t]+(?:day|week))\b'
    r'|(?:a|one|your)[ \t]+new[ \t]+(?:alaska[ .]?ai[ \t]+|ai[ \t]+)*stor(?:y|ies)[ \t]+every[ \t]+(?:day|week)'
    r')', re.I)
BAIT = re.compile(r'(?:^|[.!?\n]\s*)(?:thoughts|agree|what do you think|who agrees)\s*\?', re.I)
CLOCK = re.compile(r'\b(\d{1,2}):(\d{2})(?:[ \t]*([ap])\.?[ \t]?m\b\.?)?', re.I)
# Rule 9, number first. Platforms where the post opens with a hard number at publish time.
NUMBER_FIRST = frozenset({'facebook', 'instagram', 'tiktok', 'x', 'threads', 'linkedin', 'bluesky'})
HOOK_WORDS = 6               # the head scripts/view_tracker.py hook_of() reads
INSTAGRAM_MAX_WORDS = 55     # rule 10, under the scorecard's 60 word short band
SPELLED = frozenset(
    'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen '
    'sixteen seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety '
    'hundred hundreds thousand thousands million millions billion billions trillion dozen dozens '
    'half zero'.split())
NOT_A_COUNT = frozenset({'no', 'any', 'every', 'some', 'each', 'someone', 'anyone', 'everyone'})
MONTH_WORD = re.compile(r'^(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?$', re.I)
ABBREV_END = re.compile(r'(?:\b(?:jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|no|mr|ms|mrs|dr|st|'
                        r'sen|rep|gov|gen|lt|col|vs|inc|co|corp|jr|sr|approx|est|fig)\.|\b[A-Z]\.)$', re.I)
IDENTIFIER_WORDS = frozenset({'section', 'sec', 'no', 'number', 'ordinance', 'resolution', 'bill',
                              'docket', 'case', 'order', 'rule', 'chapter', 'title', 'article', 'item',
                              'rfp', 'contract', 'route', 'highway', 'district', 'precinct', 'h.r', 'hb',
                              'sb', 'hjr', 'sjr', 'hcr', 'scr', 'ao', 'eo', 'form', 'part'})
YEAR_LEADS = frozenset({'in', 'by', 'since', 'until', 'till', 'through', 'from', 'before', 'after', 'of',
                        'to', 'during', 'for'})
QUESTION_WORDS = frozenset({'who', 'what', 'why', 'how', 'where', 'which'})
HASHTAG_LINE = re.compile(r'^[ \t]*(?:#\w+[ \t]*)+$', re.M)
CREDIT_LINE = re.compile(r'^[^\n]*(?:incompetech\.com|creativecommons\.org|Kevin MacLeod|'
                         r'Licensed under CC BY)[^\n]*$', re.M | re.I)

# Rule 11, brand claims (marketing brand-review: unsubstantiated superlatives and comparative
# claims). Alaska AI speaking about itself: the name used as a subject, or we, our, us.
BRAND_SELF = (r"(?:alaska[ .]?ai(?:hq)?(?:['’]s)?(?=\s+(?:is|was|has|remains|stays|became|gives|brings|"
              r"tracks|covers|reports|delivers|offers|tells|reads|['’]s)\b|[ \t]*[,.!]|$)|alaska\.ai|"
              r"alaska[ .]?ai['’]s\b|alaskaaihq|alaskaai_|\bwe(?:['’](?:re|ve|ll))?\b|\bour\b|(?-i:\b[Uu]s\b)|"
              r"\bthis (?:publication|newsroom|page|feed|account|channel|newsletter|outlet)\b)")
SUPERLATIVE = (r"(?:the best|best\b|the only\b|number one|no\.?[ \t]*1\b|#[ \t]?1\b|most "
               r"(?:trusted|reliable|accurate|complete|comprehensive|thorough|credible|read|followed|"
               r"popular|authoritative|respected|in-depth)|the leading|leading (?:source|outlet|newsroom|"
               r"publication|voice)|unmatched|unrivall?ed|unbeatable|unparall?eled|second to none|"
               r"the go-to|go-to (?:source|place|outlet|newsroom)|the first to (?:report|break|publish|"
               r"cover|track|tell)|first to (?:report|break|publish)|the fastest|the biggest|the largest|"
               r"the top (?:source|outlet|newsroom|publication|account))")
COMPARATIVE = (r"(?:(?:better|faster|more (?:accurate|reliable|complete|trusted|thorough|"
               r"comprehensive|credible))[ \t]+than|ahead of (?:every|other|the other|all|any)|"
               r"than (?:any|every|all) (?:other )?(?:newsroom|outlet|publication|source|account|"
               r"page|newspaper|station|reporter)s?)")
MEDIA_NOUN = (r"(?:newsroom|publication|outlet|news source|source (?:for|of) (?:alaska |ai |alaska ai )?"
              r"(?:news|coverage|reporting)|newsletter|coverage|reporting|place to (?:follow|track|read|"
              r"get|find|learn)|account to follow|page to follow|feed to follow|ai news)")
BRAND_CLAIM = re.compile(
    BRAND_SELF + r"[^.!?\n]{0,40}?\b(?:is|are|['’]re|['’]s|remains?|stays?|became|has been|have been|"
    r"is now|was)\b[^.!?\n]{0,30}?(?:" + SUPERLATIVE + r"|" + COMPARATIVE + r")"
    r"|(?<!['’]s )\b(?:" + SUPERLATIVE + r")[ \t]+(?:\w+[ \t]+){0,3}?" + MEDIA_NOUN + r"\b"
    r"|" + BRAND_SELF + r"[^.!?\n]{0,60}?" + COMPARATIVE, re.I)
ATTRIBUTION = re.compile(r"\b(?:says?|said|according to|calls?|called|claims?|claimed|writes?|wrote|"
                         r"reports?|reported|describes?|described|ranks?|ranked|named)\b", re.I)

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


def follow_lines(text):
    """Every sentence in text that asks the reader to follow or subscribe, in order."""
    found = []
    for line in text.split('\n'):
        for sentence in re.split(r'(?<=[.!?])[ \t]+', line):
            if sentence.strip() and FOLLOW_ASK.match(sentence):
                found.append(sentence.strip())
    return found


def strip_follow(text):
    """Remove every follow-for sentence. Returns (text, removed anything)."""
    if not follow_lines(text):
        return text, False
    lines = []
    for line in text.split('\n'):
        sentences = re.split(r'(?<=[.!?])[ \t]+', line)
        kept = [x for x in sentences if not (x.strip() and FOLLOW_ASK.match(x))]
        if len(kept) == len(sentences):
            lines.append(line)
        elif any(x.strip() for x in kept):
            lines.append(' '.join(x.strip() for x in kept if x.strip()))
    return _tidy('\n'.join(lines)), True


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


def _plain(text):
    """The words a reader sees: HTML tags gone, a LinkedIn mention read as its Page name."""
    text = re.sub(r'@\[([^\]\n]+)\]\(urn:li:[a-zA-Z]+:[0-9]+\)', r'\1', text or '')
    text = re.sub(r'<[^<>\n]*>', ' ', text)
    return re.sub(r'&(?:amp|nbsp|quot|#[0-9]+);', ' ', text)


def opening_words(text, limit=HOOK_WORDS):
    """The first words of the post: its first line, cut at the end of the first sentence (an
    abbreviation like "Nov." or "U.S." does not end it), at most limit words."""
    line = next((l.strip() for l in _plain(text).split('\n') if l.strip()), '')
    words = []
    for token in line.split():
        words.append(token)
        if len(words) >= limit:
            break
        if re.search(r'[.!?]["”’)]*$', token) and not ABBREV_END.search(token) \
                and not re.fullmatch(r'[$]?\d[\d,]*\.', token):
            break
    return words


def _bare(token):
    return token.strip('"“”‘’\'()[]{},;:!?*_').rstrip('.')


def is_hard_number(token, before='', after=''):
    """A dollar amount, count, percent, date or measurement: any token with a digit ("$54",
    "6,800", "45%", "7.4", "Nov. 29", "715-acre", "3x", "11-1"), or a number written out ("Nine",
    "seventy-seven", "Half"). Not a number from the story: an identifier ("H.R. 2347",
    "Section 224", "HB 12", "Ordinance 2026-42"), a year standing alone as a label ("the final
    2027 plan"; "in 2027" and "September 2025" are dates and count), "one of" and "no one"."""
    bare = _bare(token)
    prev = _bare(before).lower().rstrip('.')
    if re.search(r'\d', bare):
        if prev in IDENTIFIER_WORDS or re.fullmatch(r'(?:h\.?r|s|h\.?b|s\.?b|h\.?j\.?r|s\.?j\.?r|ao|eo)', prev):
            return False
        if re.fullmatch(r'(?:19|20)\d\d', bare):
            return prev in YEAR_LEADS or bool(MONTH_WORD.match(_bare(before))) or not before
        return True
    parts = [p for p in re.split(r'[-‐]', bare.lower()) if p]
    if parts and all(p in SPELLED for p in parts):
        if parts == ['one']:
            return prev not in NOT_A_COUNT and _bare(after).lower() != 'of'
        return True
    return False


def number_first(text, limit=HOOK_WORDS):
    """The hard number that opens the post, or None."""
    words = opening_words(text, limit)
    full = opening_words(text, limit + 1)
    for i, token in enumerate(words):
        if is_hard_number(token, words[i - 1] if i else '', full[i + 1] if i + 1 < len(full) else ''):
            return _bare(token)
    return None


def question_opener(text):
    """True when the post opens with a question: its first sentence ends with a question mark
    or its first word is who, what, why, how, where or which."""
    line = next((l.strip() for l in _plain(text).split('\n') if l.strip()), '')
    first = re.split(r'(?<=[.!?])\s', line, maxsplit=1)[0].strip().strip('"“”')
    lead = _bare(line.split()[0]).lower() if line.split() else ''
    return first.endswith('?') or lead in QUESTION_WORDS


def caption_words(text):
    """Words in a caption the way scripts/view_tracker.py counts them, without the hashtag lines
    and the music licence credit, which a reader skips."""
    body = CREDIT_LINE.sub('', HASHTAG_LINE.sub('', _plain(text)))
    return len(re.findall(r"[a-z0-9$][a-z0-9$'.,-]*", body.lower()))


def brand_claims(text):
    """Unsourced superlatives or comparative claims Alaska AI makes about itself. A sentence
    that quotes or names a source for the claim passes, so does a superlative about the
    story's subject."""
    found = []
    plain = _plain(text)
    for sentence in re.split(r'(?<=[.!?])\s+|\n+', plain):
        for match in BRAND_CLAIM.finditer(sentence):
            quoted = any(a < match.start() < b for a, b in (
                (q.start(), q.end()) for q in re.finditer(r'"[^"]*"|“[^”]*”', sentence)))
            if quoted or ATTRIBUTION.search(sentence):
                continue
            found.append(match.group(0).strip())
    return found


def hook_problems(platform, text, field='body'):
    """Rules 9 and 10 for the post a platform shows. Publish time only."""
    problems = []
    if platform in NUMBER_FIRST:
        if question_opener(text):
            problems.append('%s on %s opens with a question (number first: open with a hard number '
                            'from the story)' % (field, platform))
        elif not number_first(text):
            problems.append('%s on %s does not open with a hard number. Put a dollar amount, count, '
                            'percent, date or measurement from the story in its first %d words '
                            '(it opens "%s")' % (field, platform, HOOK_WORDS,
                                                 ' '.join(opening_words(text))))
    if platform == 'instagram':
        count = caption_words(text)
        if count > INSTAGRAM_MAX_WORDS:
            problems.append('%s on instagram is %d words, an Instagram caption is at most %d (the short '
                            'band wins there). Write a short Instagram caption for this manifest'
                            % (field, count, INSTAGRAM_MAX_WORDS))
    return problems


def _voice_problems(text, label):
    try:
        import voice_mode
    except ImportError:                                    # pragma: no cover
        return []
    return voice_mode.problems(text, label)


def review(platform, text, *, kind=None, placement='feed', headline=None, x_text=None,
           field='body', allow_short=False, rewrite=True, hooks=None):
    """Check one caption for one platform. Returns a Result with the rewritten text.

    rewrite=False is the publish-time mode: a dash, semicolon, colon or follow-for line is
    refused, so the writer fixes the copy (a dry run surfaces it before anything posts). Moving a
    source line or a bare link and joining the LinkedIn opening still happen, because those
    rewrites are exact. rewrite=True is the audit mode for a post already live, where a follow-for
    line is stripped.
    hooks (default: publish mode, the post a platform shows, never a Story) turns on rules 9 and
    10, number first and short Instagram.
    """
    fixes, blocks, sources = [], [], []
    if not isinstance(text, str):
        return Result(text, fixes, [field + ' must be text'], sources)
    out = text.replace('\r\n', '\n')

    out, removed = strip_sources(out)
    if removed:
        sources += removed
        fixes.append('moved the source line out of the post text')
    asks = follow_lines(out)
    if asks and rewrite:
        out, _ = strip_follow(out)
        fixes.append('removed a follow-for line')
    elif asks:
        blocks.append('%s on %s has a follow-for line ("%s"). Delete it where the copy is written; the '
                      'owner never wants one (December 3rd, 2026)' % (field, platform, asks[0][:80]))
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
    if hooks is None:
        hooks = not rewrite and not allow_short and placement != 'story'
    if hooks:
        blocks += hook_problems(platform, out, field)
    for claim in brand_claims(out):
        blocks.append('%s on %s makes an unsourced claim about Alaska AI itself ("%s"). Say what '
                      'the story shows, or name who said it' % (field, platform, claim))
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
    body = 'The Fairbanks pause runs 18 months. ' * 6
    for ask in ('Follow for a new Alaska AI story every day.', 'Follow along for the next one.',
                'Follow us on Instagram.', 'Follow @alaskaai for more.', 'Hit follow so you never miss one.',
                'Like and follow for more Alaska AI.', 'Subscribe for a weekly Alaska AI roundup.',
                'A new Alaska AI story every day.', 'Follow Alaska.Ai for daily AI news.',
                'Follow the page to get every decision.'):
        r = review('facebook', body + '\n\n' + ask, rewrite=False)
        assert any('follow-for line' in b for b in r.blocks), (ask, r.blocks)
        r = review('facebook', body + ask, rewrite=True)
        assert r.ok and r.text == body.strip() and r.fixes == ['removed a follow-for line'], (ask, r.text, r.fixes)
    for news in ('Crews follow the river every day.', 'Follow-up hearings happen weekly.',
                 'The board will follow the plan.', 'Follow the money and it leads to Nikiski.'):
        r = review('facebook', body + news, rewrite=False)
        assert r.ok and r.text.endswith(news), (news, r.blocks)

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
    # Rules 9 to 11 (owner, December 6th, 2026).
    for opener, number in (('Nine governors back a pause.', 'Nine'), ('On Nov. 10 the state gave 6,800 acres.', '10'),
                           ('Alaska Fish and Game marked 107,527 caribou.', '107,527'),
                           ('Seventy-seven thousand trips to care.', 'Seventy-seven'),
                           ('Mat-Su has the land. Its 6,800 acres wait.', None),
                           ('No one aboard for months.', None)):
        assert number_first(opener) == number, (opener, number_first(opener))
    r = review('x', 'Mat-Su has the data center land.', rewrite=False)
    assert any('hard number' in b for b in r.blocks), r.blocks
    r = review('threads', 'How 3 utilities buy LNG.', rewrite=False)
    assert any('opens with a question' in b for b in r.blocks), r.blocks
    assert review('pinterest', 'Alaska AI data center land in Mat-Su', rewrite=False).ok
    assert review('x', 'Mat-Su has the data center land.', rewrite=True).ok
    r = review('instagram', '6,800 acres. ' + 'More words here. ' * 20, rewrite=False)
    assert any('at most 55' in b for b in r.blocks), r.blocks
    assert review('instagram', '6,800 acres. ' + 'More words here. ' * 15 + '\n\n#A #B #C', rewrite=False).ok
    for claim in ('Alaska AI is the most trusted source on this.', 'We are the only newsroom on it.',
                  'Our reporting is more accurate than any other outlet.', 'The best place to follow Alaska AI.'):
        assert brand_claims(claim), claim
    for fine in ('Saildrone says its Voyager is the first to cross the Arctic Circle.',
                 'Alaska is the only state with no rule.', 'We read the only public copy.',
                 '"The best AI newsroom in Alaska," the mayor said.', 'It is the largest site in the US.'):
        assert not brand_claims(fine), fine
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
