#!/usr/bin/env python3
"""THE SEVEN DAY STORY RULE, enforced in code (owner, December 7th, 2026).

"We should not be covering the same story two days in a row ever. I mean, we shouldn't even
talk about the same thing in a week." And: "unless something is massive, there's not even a
reason we should be hitting it multiple times... you need to figure out deduplication for the
entire system as a whole." On December 7th Alaska X tried again four stories that had already
run on December 6th (the nine incoming governors, the satellite internet share, the
ConocoPhillips tech chief, the Medicaid travel authorizations) and the Army robot mules story
sat in the X queue for a second day. Each lane checked only its own ledger, and nothing checked
at publish, so this file is the one check every Alaska lane shares.

WHAT COUNTS AS COVERAGE
  Everything the alaska_ai profile published or has scheduled in the last 7 days, on every
  platform, read live from Upload-Post (history and the scheduled queue, the record of what
  actually went out whichever lane or one-off sent it), plus every lane's own ledger
  (ledger/topics.json, ledger/velocity.json, ledger/agency_stories.json and
  docs/videos/videos.json where this repository has them). A failed post is not coverage.
  The weekly roundup (<date>-weekly) and the deadline alerts (<date>-alert) recap by design,
  so they are neither checked nor counted.

WHAT COUNTS AS THE SAME STORY (no model call, a lookup)
  Each post or ledger entry becomes a fingerprint of its distinctive signals: exact figures
  ($25,659.25, 77,540, $24.7 million), bill and record numbers (H.R. 2347, RFP 2026-1600-0073),
  named people, places, agencies and companies (ConocoPhillips, Telligen, Skydio, AIDEA), the
  quoted phrases and the rarer topic words. Words every Alaska AI post says (Alaska, AI,
  Anchorage, data, state) weigh nothing, and each signal is weighted by how rare it is across
  the week. Two fingerprints are the same story when their shared weight passes MATCH_SCORE and
  covers MATCH_SHARE of the smaller one. Measured on December 4th to 7th, 2026 (the self-test
  replays it): every December 7th repeat matches its December 6th story. Different stories
  do not match, except different stories on one topic in the same week (the AIDEA board, the
  Mat-Su land and the STAK moratorium data center stories), which is the owner's "same thing
  in a week".

THE RULE
  At story pick (`check`, `candidates`): a candidate that matches anything covered or scheduled
  in the last 7 days, today included, is a REPEAT. Pick another story.
  At publish (`publish_check`, run by scripts/upload_post_rest.py upload() before every Alaska
  post): a post is a REPEAT when it matches coverage from another day. Its own edition's other
  platform copies and X series posts (the jobs in its own receipt directory, inside ROLLOUT
  hours of the edition's first post) are its rollout, not a repeat, and so is a match on the
  same Alaska day. A REPEAT raises and nothing is sent.

THE ONE EXCEPTION, a major new development, logged
  `python3 scripts/story_guard.py override --edition <id> --date YYYY-MM-DD --url <primary>
   --what "<the new development>" --why "<why it is major>"` records it in ledger/story_guard.json.
  It passes only when the development is dated within FRESH_DAYS of today and after the last
  day the story ran, with a primary https source and a reason. Every pass on an override, and
  every block, is logged in ledger/story_guard.json with its reason.

  python3 scripts/story_guard.py recent                       the last 7 days, one line a story
  python3 scripts/story_guard.py check --headline ... [--text ...] [--entities a,b] [--keywords a,b]
  python3 scripts/story_guard.py candidates --file out/<date>/candidates.json [--write FILE]
  python3 scripts/story_guard.py manifest --manifest <manifest.json> --receipt-dir <dir>
  python3 scripts/story_guard.py override --edition <id> --date ... --url ... --what ... --why ...
  python3 scripts/story_guard.py --self-test

Exit codes: 0 clear, 1 REPEAT, 2 usage or read error (a failed read never passes a post).
This file is shared by alaskaaicarousels and alaska-ai-weekly, and the one-off posting tools.
Keep every copy identical.
"""
from __future__ import annotations

import argparse
import json
import math
import os
import re
import sys
import time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
PROFILE = 'alaska_ai'
WINDOW_DAYS = 7          # owner: "we shouldn't even talk about the same thing in a week"
ROLLOUT_HOURS = 30       # one edition's platform copies, nightly run to last window
FRESH_DAYS = 5           # a major new development is as fresh as a lead (freshness_gate.py)
MATCH_SCORE = 3.0        # shared signal weight
MATCH_SHARE = 0.28       # share of the smaller fingerprint's weight
SHORT_SHARE = 0.75       # a short post: most of its own signals shared
SHORT_SCORE = 1.2
CACHE = Path(os.environ.get('STORY_GUARD_CACHE', '/tmp/story_guard_history.json'))
CACHE_SECONDS = 600
LOG = REPO / 'ledger' / 'story_guard.json'
EXEMPT = re.compile(r'.*-(weekly|alert)$')
try:
    from zoneinfo import ZoneInfo
    ALASKA = ZoneInfo('America/Anchorage')
except Exception:  # pragma: no cover
    ALASKA = timezone(timedelta(hours=-9))

# Words that every Alaska AI post says. They name no story, so they never vote.
STOP = set('''
a an and are as at be been but by can could did do does for from had has have he her his how i if in
into is it its just may more most my new no not now of on one or our out over said says she so some
than that the their them then there these they this those to too two up us was we were what when
where which while who why will with would you your yet also after before about all any each every
first last next only other same such very much many few here own per via under between still both
alaska alaskan alaskans ai artificial intelligence anchorage state states statewide news story
today week year years month day days monday tuesday wednesday thursday friday saturday sunday
january february march april may june july august september october november december
jan feb mar apr jun jul aug sep sept oct nov dec percent million billion thousand dollars
data center centers program plan plans public people new government agency federal local city
borough tool tools system systems use used using says said report reports read full sources source
link bio follow comment share alaskaaihq com www https http org gov the we're it's that's don't
three four five six seven eight nine ten twelve hundred number numbers first second third
model models machine learning software company companies
'''.split())
GENERIC_ENTITIES = {'alaska', 'ai', 'alaska ai', 'us', 'u.s.', 'usa', 'llc', 'inc', 'fy', 'ceo', 'cio',
                    'cto', 'the', 'anchorage', 'juneau', 'fairbanks'}
WORD = re.compile(r"[A-Za-z][A-Za-z'.&-]*[A-Za-z]|[A-Za-z]")
NUMBER = re.compile(r'\$?\d[\d,]*(?:\.\d+)?(?:\s*(?:million|billion|%|percent))?', re.I)
BILL = re.compile(r'\b(?:H\.?\s?R\.?|S\.|HB|SB|HJR|SJR|HCR|SCR|RFP|ITB|RFQ|AO|Ordinance|Resolution)'
                  r'\s?(?:No\.?\s?)?(\d[\d-]*)', re.I)
QUOTE = re.compile(r'[“"]([^”"]{12,120})[”"]')


def _norm_number(raw):
    text = raw.lower().replace(',', '').replace('$', '').replace('percent', '%').strip()
    scale = ''
    for word in ('million', 'billion'):
        if word in text:
            scale, text = word[0], text.replace(word, '').strip()
    pct = text.endswith('%')
    text = text.rstrip('%').strip()
    try:
        value = float(text)
    except ValueError:
        return None
    digits = len(re.sub(r'\D', '', text))
    if not scale and not pct and '.' not in text and 1900 <= value <= 2100:
        return None  # a year names no story
    if not scale and not pct and digits < 3:
        return None  # 7, 12, 50 are everywhere
    if pct and digits < 2:
        return None
    return ('%s%s%s' % (('%g' % value), scale, '%' if pct else ''))


def fingerprint(text='', entities=(), keywords=(), sources=()):
    """Signal -> base weight. Numbers 3, bill/record numbers 4, quotes 3, names 2, words 0.6."""
    text = story_text(text)
    sig = {}

    def add(key, weight):
        sig[key] = max(sig.get(key, 0), weight)

    for match in BILL.finditer(text):
        prefix = re.sub(r'[^a-z]', '', match.group(0).split(match.group(1))[0].lower())
        add('bill:%s%s' % (prefix, match.group(1)), 4)
    for match in NUMBER.finditer(text):
        value = _norm_number(match.group(0))
        if value:
            add('num:' + value, 3)
    for match in QUOTE.finditer(text):
        words = [w.lower() for w in WORD.findall(match.group(1))]
        if len(words) >= 3:
            add('quote:' + ' '.join(words[:6]), 3)
    # Names: capitalized words, plus acronyms. The first word of a sentence counts only when the
    # same word is capitalized again elsewhere, or it is an acronym or a camel-case brand.
    tokens = re.findall(r"[A-Za-z][A-Za-z'&.-]*|[.!?\n]", text)
    caps = {}
    start = True
    for token in tokens:
        if token in '.!?\n':
            start = True
            continue
        clean = re.sub(r"['’]s$", '', token).strip(".'-&").lower()
        if token[0].isupper() and clean not in STOP and clean not in GENERIC_ENTITIES and len(clean) > 1:
            special = token.isupper() or re.search(r'[a-z][A-Z]', token)
            caps.setdefault(clean, [0, 0, bool(special)])
            caps[clean][0 if start else 1] += 1
        start = False
    for name, (at_start, inside, special) in caps.items():
        if inside or special:
            add('name:' + name, 2)
    for item in entities or ():
        for part in WORD.findall(str(item)):
            clean = re.sub(r"['’]s$", '', part.lower()).strip(".'-&")
            if clean not in STOP and clean not in GENERIC_ENTITIES and len(clean) > 2:
                add('name:' + clean, 2)
        for value in (_norm_number(m.group(0)) for m in NUMBER.finditer(str(item))):
            if value:
                add('num:' + value, 3)
    for word in WORD.findall(text + ' ' + ' '.join(map(str, keywords or ()))):
        clean = re.sub(r"['’]s$", '', word.lower()).strip(".'-&")
        if len(clean) >= 5 and clean not in STOP and clean not in GENERIC_ENTITIES and ('name:' + clean) not in sig:
            add('word:' + clean, 0.6)
    for url in sources or ():
        url = str(url).split('?')[0].rstrip('/').lower()
        if url.startswith('http') and url.count('/') >= 4:
            add('src:' + url, 5)
    return sig


def promote_names(prints):
    """A name is a name everywhere: "Texas, Georgia..." opens a sentence in one post and sits
    mid-sentence in another. Any word some fingerprint knows as a name weighs as a name in all."""
    names = {k[5:] for sig in prints for k in sig if k.startswith('name:')}
    for sig in prints:
        for key in [k for k in sig if k.startswith('word:') and k[5:] in names]:
            sig['name:' + key[5:]] = max(sig.pop(key) and 2, sig.get('name:' + key[5:], 0))
    return prints


def idf_table(prints, days=None):
    """How rare each signal is, counted in DAYS, not posts: one story's ten platform copies land
    on one day and must not make its own names look common. A signal on most days of the week
    (Chugach, Fish and Game) weighs little; one on a single day weighs most."""
    days = days or list(range(len(prints)))
    seen = {}
    for sig, day in zip(prints, days):
        for key in sig:
            seen.setdefault(key, set()).add(day)
    n = max(len(set(days)), 7)
    return {key: max(0.15, math.log((n + 1) / (len(d) + 0.5)) / math.log(n + 1)) for key, d in seen.items()}


def similarity(a, b, idf):
    shared = set(a) & set(b)
    weigh = lambda sig, key: sig[key] * idf.get(key, 1.0)
    score = sum(min(weigh(a, k), weigh(b, k)) for k in shared)
    smaller = min(sum(weigh(a, k) for k in a), sum(weigh(b, k) for k in b)) or 1.0
    strong = [k for k in shared if not k.startswith('word:')]
    return score, score / smaller, sorted(shared, key=lambda k: -weigh(a, k))[:8], bool(strong)


def same_story(a, b, idf):
    score, share, shared, strong = similarity(a, b, idf)
    hit = strong and ((score >= MATCH_SCORE and share >= MATCH_SHARE)
                      # A short post (an X line, a pin title) shares most of what little it has.
                      or (share >= SHORT_SHARE and score >= SHORT_SCORE and len(shared) >= 2))
    return hit, score, share, shared


def parse_time(value):
    if not value:
        return None
    if isinstance(value, (int, float)):
        return datetime.fromtimestamp(value, timezone.utc)
    text = str(value).strip().replace('Z', '+00:00')
    if len(text) == 10:
        return datetime.fromisoformat(text + 'T20:00:00+00:00')  # a ledger date, Alaska midday
    moment = datetime.fromisoformat(text)
    return moment if moment.tzinfo else moment.replace(tzinfo=timezone.utc)


def alaska_day(moment):
    return moment.astimezone(ALASKA).date()


# ---------------------------------------------------------------- coverage


def _post_text(item):
    parts = [item.get('post_title') or item.get('title') or '', item.get('post_caption') or item.get('caption') or '',
             item.get('description') or '']
    for content in (item.get('platform_content') or {}).values():
        if isinstance(content, dict):
            parts += [content.get('title') or '', content.get('caption') or '']
    text = '\n'.join(p for p in parts if p)
    return re.sub(r'<[^>]+>', ' ', text)


# Lines every post carries whatever its story: music credits, links, sign-up asks, hashtags.
BOILER = re.compile(r'(incompetech|creativecommons|kevin macleod|licensed under|music:|sound collection|'
                    r'https?://|www\.|alaskaaihq|subscribe|link in bio|full story and every source|^#|'
                    r'^\s*source[s]?\b)', re.I | re.M)


def story_text(text):
    """The story's own words: boilerplate sentences, links, hashtags and @-mentions removed."""
    text = re.sub(r'https?://\S+|www\.\S+', ' ', str(text or ''))
    text = re.sub(r'</?[a-zA-Z][^>]{0,40}>', ' ', text)  # Telegram's HTML tags
    text = re.sub(r'@\[([^\]]+)\]\([^)]*\)', r'\1', text)  # LinkedIn mention markup keeps the name
    text = re.sub(r'[#@][\w.]+', ' ', text)
    parts = re.split(r'(?<=[.!?])\s+|\n+', text)
    return '\n'.join(p for p in parts if p.strip() and not BOILER.search(p))


def history_items(send, since, pages=30):
    """alaska_ai posts from Upload-Post history, newest first, back to `since`. Raises on a
    failed read: a post is never let through on coverage nobody read."""
    out = []
    for page in range(1, pages + 1):
        status, data = send('/uploadposts/history?page=%d&limit=100' % page)
        if not 200 <= status < 300:
            raise RuntimeError('story guard could not read Upload-Post history, HTTP %d' % status)
        data = data.get('result', data) if isinstance(data, dict) else {}
        items = data.get('history') or data.get('items') or data.get('posts') or []
        oldest = None
        for item in items:
            at = parse_time(item.get('upload_timestamp'))
            oldest = at if oldest is None or (at and at < oldest) else oldest
            if item.get('profile_username') != PROFILE or not at or at < since:
                continue
            if item.get('success') is False:
                continue  # it never went out
            out.append({'at': at.isoformat(), 'platform': item.get('platform'), 'text': _post_text(item),
                        'request_id': item.get('request_id'), 'job_id': item.get('job_id'),
                        'kind': 'live', 'url': item.get('post_url')})
        if not items or (oldest and oldest < since):
            return out
    return out


def scheduled_items(send):
    status, data = send('/uploadposts/schedule')
    if not 200 <= status < 300:
        raise RuntimeError('story guard could not read the Upload-Post schedule, HTTP %d' % status)
    data = data.get('result', data) if isinstance(data, dict) else {}
    rows = data.get('scheduled_posts') or data.get('items') or data.get('posts') or []
    out = []
    for item in rows:
        if item.get('profile_username') != PROFILE:
            continue
        at = parse_time(item.get('scheduled_date'))
        out.append({'at': at.isoformat() if at else None, 'platform': ','.join(item.get('platforms') or []),
                    'text': _post_text(item), 'job_id': item.get('job_id'), 'kind': 'scheduled'})
    return out


def ledger_items(since, repo=REPO):
    """Every lane's own record, where this repository has it, so the check still knows a story
    whose posts aged out of a history page."""
    out = []

    def load(rel):
        path = repo / rel
        try:
            return json.loads(path.read_text())
        except (OSError, ValueError):
            return None

    topics = load('ledger/topics.json') or {}
    for e in topics.get('entries', []):
        out.append({'at': e.get('run_date'), 'text': ' '.join(str(e.get(k) or '') for k in ('headline', 'topic')),
                    'entities': e.get('entities') or [], 'keywords': e.get('keywords') or [],
                    'kind': 'ledger', 'edition': e.get('run_date'), 'lane': 'deck No.%s' % e.get('carousel_no')})
    velocity = load('ledger/velocity.json') or {}
    for e in velocity.get('posts', []):
        out.append({'at': e.get('published'), 'text': ' '.join(str(e.get(k) or '') for k in ('headline', 'angle')),
                    'entities': e.get('entities') or [], 'keywords': e.get('keywords') or [],
                    'kind': 'ledger', 'edition': e.get('edition_id'), 'lane': 'velocity'})
    agency = load('ledger/agency_stories.json') or {}
    for e in agency.get('stories', []):
        out.append({'at': e.get('published'), 'text': ' '.join(str(e.get(k) or '') for k in ('headline', 'dek')),
                    'kind': 'ledger', 'edition': e.get('edition_id'), 'lane': 'agency story'})
    videos = load('docs/videos/videos.json') or {}
    for e in videos.get('videos', []) if isinstance(videos, dict) else []:
        out.append({'at': e.get('date') or e.get('published'), 'kind': 'ledger', 'lane': 'film',
                    'text': ' '.join(str(e.get(k) or '') for k in ('title', 'headline', 'description', 'summary')),
                    'edition': e.get('slug') or e.get('date')})
    keep = []
    for item in out:
        at = parse_time(item['at']) if item.get('at') else None
        if at and at >= since and not EXEMPT.fullmatch(str(item.get('edition') or '')):
            item['at'] = at.isoformat()
            keep.append(item)
    return keep


def coverage(send, now=None, repo=REPO, use_cache=True):
    now = now or datetime.now(timezone.utc)
    since = now - timedelta(days=WINDOW_DAYS)
    live = None
    if use_cache and CACHE.exists():
        try:
            cached = json.loads(CACHE.read_text())
            if time.time() - cached['fetched'] < CACHE_SECONDS and cached['since'] <= since.isoformat():
                live = cached['items']
        except (OSError, ValueError, KeyError):
            live = None
    if live is None:
        live = history_items(send, since)
        if use_cache:
            try:
                CACHE.write_text(json.dumps({'fetched': time.time(), 'since': since.isoformat(), 'items': live}))
            except OSError:
                pass
    # The schedule is read fresh every time: this run's own earlier uploads are in it.
    return live + scheduled_items(send) + ledger_items(since, repo)


# ---------------------------------------------------------------- the check


def overrides(repo=REPO):
    try:
        return json.loads((repo / 'ledger' / 'story_guard.json').read_text()).get('overrides', {})
    except (OSError, ValueError):
        return {}


def log(event, repo=REPO):
    path = repo / 'ledger' / 'story_guard.json'
    try:
        data = json.loads(path.read_text())
    except (OSError, ValueError):
        data = {'_about': 'Written only by scripts/story_guard.py. overrides are the major new '
                          'developments a run named, by edition; log is every block and every '
                          'override pass, newest last.', 'overrides': {}, 'log': []}
    data.setdefault('log', []).append(event)
    data['log'] = data['log'][-400:]
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(data, indent=1) + '\n')
    except OSError:
        pass


def override_problem(entry, last_day, today):
    if not isinstance(entry, dict):
        return 'no major new development is recorded for this edition'
    try:
        when = date.fromisoformat(str(entry.get('date')))
    except ValueError:
        return 'the development has no date'
    if when <= last_day:
        return 'the development (%s) is not newer than the last day the story ran (%s)' % (when, last_day)
    if (today - when).days > FRESH_DAYS or when > today + timedelta(days=1):
        return 'the development (%s) is not within %d days of today' % (when, FRESH_DAYS)
    if not str(entry.get('url', '')).startswith('https://'):
        return 'the development needs its primary https source'
    if len(str(entry.get('what', '')).strip()) < 20 or len(str(entry.get('why', '')).strip()) < 20:
        return 'say what the development is and why it is major'
    return None


def judge(candidate, items, when=None, own=(), edition=None, pick=False, repo=REPO):
    """Return {'verdict': 'clear'|'repeat'|'override', 'matches': [...], 'reason': str}."""
    when = when or datetime.now(timezone.utc)
    if edition and EXEMPT.fullmatch(edition):
        return {'verdict': 'clear', 'matches': [], 'reason': 'the weekly roundup and deadline alerts recap by design'}
    cand = fingerprint(candidate.get('text', ''), candidate.get('entities'), candidate.get('keywords'),
                       candidate.get('sources'))
    prints = [fingerprint(i.get('text', ''), i.get('entities'), i.get('keywords')) for i in items]
    promote_names(prints + [cand])
    days = [str(alaska_day(parse_time(i['at']))) if i.get('at') else 'none' for i in items]
    idf = idf_table(prints + [cand], days + [str(alaska_day(when))])
    own = {x for x in own if x}
    first_own = min((parse_time(i['at']) for i in items if i.get('at')
                     and (i.get('job_id') in own or i.get('request_id') in own)), default=None)
    today = alaska_day(when)
    matches = []
    for item, sig in zip(items, prints):
        if not item.get('at'):
            continue
        hit, score, share, shared = same_story(cand, sig, idf)
        if not hit:
            continue
        at = parse_time(item['at'])
        if abs((at - when).total_seconds()) > WINDOW_DAYS * 86400:
            continue
        mine = item.get('job_id') in own or item.get('request_id') in own or (
            edition and item.get('edition') == edition)
        if not pick:
            if mine and item.get('kind') == 'ledger':
                continue  # this edition's own ledger line
            if mine and first_own and (when - first_own) <= timedelta(hours=ROLLOUT_HOURS):
                continue  # this edition's own rollout
            if alaska_day(at) == today:
                continue  # the same Alaska day: a platform copy, not a second day
        matches.append({'at': at.isoformat(), 'day': str(alaska_day(at)), 'kind': item.get('kind'),
                        'platform': item.get('platform') or item.get('lane'), 'score': round(score, 1),
                        'share': round(share, 2), 'shared': shared,
                        'text': re.sub(r'\s+', ' ', item.get('text', ''))[:140]})
    if not matches:
        return {'verdict': 'clear', 'matches': [], 'reason': 'nothing in the last %d days tells this story' % WINDOW_DAYS}
    matches.sort(key=lambda m: m['at'])
    last_day = max(date.fromisoformat(m['day']) for m in matches)
    entry = overrides(repo).get(edition) if edition else candidate.get('major_development')
    problem = override_problem(entry, last_day, today)
    if problem is None:
        return {'verdict': 'override', 'matches': matches,
                'reason': 'major new development: %s (%s, %s). Why major: %s' % (
                    entry['what'], entry['date'], entry['url'], entry['why'])}
    return {'verdict': 'repeat', 'matches': matches,
            'reason': 'REPEAT: this story ran on %s (%s). %s' % (
                matches[0]['day'], matches[0]['text'][:90], problem)}


def _receipt_ids(receipt_dir):
    ids = set()
    for path in Path(receipt_dir).glob('upload-post-*.json') if receipt_dir else ():
        try:
            info = json.loads(path.read_text())
        except (OSError, ValueError):
            continue
        for key in ('request_id', 'job_id'):
            if info.get(key):
                ids.add(info[key])
        response = info.get('response') or {}
        if isinstance(response, dict):
            for key in ('request_id', 'job_id'):
                if response.get(key):
                    ids.add(response[key])
    return ids


def publish_check(manifest, fields, receipt_dir, send, now=None, repo=REPO):
    """Called by upload_post_rest.upload() before every real Alaska post. Raises on a REPEAT."""
    if manifest.get('user') != PROFILE:
        return None
    edition = str(manifest.get('edition_id') or '')
    if EXEMPT.fullmatch(edition):
        return None
    text = '\n'.join(str(v) for k, v in sorted(fields.items())
                     if isinstance(v, str) and k in {'title', 'description', 'caption'} | {
                         k for k in fields if k.endswith('_title') or k.endswith('_description')
                         or k.endswith('_caption')})
    text = (str(manifest.get('title') or '') + '\n' + text).strip()
    when = parse_time(fields.get('scheduled_date')) or now or datetime.now(timezone.utc)
    items = coverage(send, now=now, repo=repo)
    result = judge({'text': text}, items, when=when, own=_receipt_ids(receipt_dir), edition=edition, repo=repo)
    event = {'at': datetime.now(timezone.utc).isoformat(), 'stage': 'publish', 'edition': edition,
             'platform': manifest.get('platform'), 'verdict': result['verdict'], 'reason': result['reason'],
             'matched': [m['day'] + ' ' + m['text'][:80] for m in result['matches'][:3]]}
    if result['verdict'] != 'clear':
        log(event, repo)
    if result['verdict'] == 'repeat':
        raise RuntimeError('story guard: %s Nothing was sent. Pick another story, or record a major '
                           'new development with scripts/story_guard.py override.' % result['reason'])
    return result


def oneoff_check(args, history_files, schedule_file, now=None, repo=REPO):
    """One-off posts go out through the Upload-Post MCP, not upload_post_rest.py, so their check
    reads saved MCP results: get_history pages (limit 100, newest first, enough pages to reach 7
    days back) and one list_scheduled. `args` is the upload_* argument JSON caption_guard.py
    checks. Optional keys never sent: _edition (the post's edition id) and _own (job or request
    ids of this post's own earlier platform copies). Returns judge()'s result."""
    now = now or datetime.now(timezone.utc)
    if args.get('user') != PROFILE:
        return {'verdict': 'clear', 'matches': [], 'reason': 'not an Alaska post'}
    edition = str(args.get('_edition') or '')
    history = []
    for path in history_files:
        data = json.loads(Path(path).read_text())
        data = data.get('result', data) if isinstance(data, dict) else {}
        history += data.get('history') or data.get('items') or data.get('posts') or []
    stamps = [parse_time(i.get('upload_timestamp')) for i in history]
    stamps = [t for t in stamps if t]
    if not stamps or min(stamps) > now - timedelta(days=WINDOW_DAYS):
        raise RuntimeError('story guard needs history back to %s; read more get_history pages'
                           % (now - timedelta(days=WINDOW_DAYS)).date())
    schedule = json.loads(Path(schedule_file).read_text())

    def send(path, *rest):
        if path.startswith('/uploadposts/history'):
            return 200, {'history': history if 'page=1&' in path else []}
        if path == '/uploadposts/schedule':
            return 200, schedule
        raise RuntimeError('story guard reads only history and the schedule')
    po = args.get('platformOptions') or {}
    text = '\n'.join([str(args.get('_headline') or ''), str(args.get('title') or ''),
                      str(args.get('description') or '')] +
                     [str(v) for k, v in sorted(po.items()) if isinstance(v, str)
                      and (k.endswith('Title') or k.endswith('Description'))])
    when = parse_time(args.get('scheduledDate')) or now
    items = coverage(send, now=now, repo=repo, use_cache=False)
    result = judge({'text': text}, items, when=when, own=set(args.get('_own') or ()), edition=edition or None,
                   repo=repo)
    if result['verdict'] != 'clear':
        log({'at': now.isoformat(), 'stage': 'one-off publish', 'edition': edition,
             'platform': ','.join(args.get('platforms') or []), 'verdict': result['verdict'],
             'reason': result['reason'], 'matched': [m['day'] + ' ' + m['text'][:80] for m in result['matches'][:3]]},
            repo)
    return result


# ---------------------------------------------------------------- CLI


def _send():
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import upload_post_rest
    return upload_post_rest.transport


def _split(value):
    return [p.strip() for p in (value or '').split(',') if p.strip()]


def _candidate_text(entry):
    return ' '.join(str(entry.get(k) or '') for k in ('headline', 'topic', 'angle', 'what', 'dek', 'summary')) + ' ' + \
        ' '.join(str((entry.get(k) or {}).get('what') or '') for k in ('primary_event',))


def recent_stories(items, idf=None):
    prints = promote_names([fingerprint(i.get('text', ''), i.get('entities'), i.get('keywords')) for i in items])
    idf = idf or idf_table(prints, [str(alaska_day(parse_time(i['at']))) for i in items])
    groups = []
    for item, sig in sorted(zip(items, prints), key=lambda p: p[0].get('at') or ''):
        for group in groups:
            if same_story(group['sig'], sig, idf)[0]:
                group['items'].append(item)
                for k, v in sig.items():
                    group['sig'][k] = max(group['sig'].get(k, 0), v)
                break
        else:
            groups.append({'sig': dict(sig), 'items': [item]})
    return groups


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    parser.add_argument('--self-test', action='store_true')
    sub = parser.add_subparsers(dest='command')
    sub.add_parser('recent')
    check = sub.add_parser('check')
    check.add_argument('--headline', required=True)
    check.add_argument('--text', default='')
    check.add_argument('--entities', default='')
    check.add_argument('--keywords', default='')
    check.add_argument('--sources', default='')
    check.add_argument('--edition')
    cands = sub.add_parser('candidates')
    cands.add_argument('--file', required=True)
    cands.add_argument('--write')
    one = sub.add_parser('oneoff')
    one.add_argument('--args', required=True)
    one.add_argument('--history', action='append', required=True)
    one.add_argument('--schedule', required=True)
    man = sub.add_parser('manifest')
    man.add_argument('--manifest', required=True)
    man.add_argument('--receipt-dir', default='')
    ov = sub.add_parser('override')
    for name in ('edition', 'date', 'url', 'what', 'why'):
        ov.add_argument('--' + name, required=True)
    args = parser.parse_args(argv)
    if args.self_test:
        return self_test()
    try:
        if args.command == 'override':
            entry = {k: getattr(args, k) for k in ('date', 'url', 'what', 'why')}
            problem = override_problem(entry, date.min, alaska_day(datetime.now(timezone.utc)))
            if problem:
                print('REFUSED: ' + problem)
                return 1
            path = REPO / 'ledger' / 'story_guard.json'
            log({'at': datetime.now(timezone.utc).isoformat(), 'stage': 'override recorded',
                 'edition': args.edition, **entry})
            data = json.loads(path.read_text())
            data.setdefault('overrides', {})[args.edition] = entry
            path.write_text(json.dumps(data, indent=1) + '\n')
            print('RECORDED: %s may pass a repeat on this development, logged.' % args.edition)
            return 0
        if args.command == 'oneoff':
            result = oneoff_check(json.loads(Path(args.args).read_text()), args.history, args.schedule)
            print('%s %s' % (result['verdict'].upper(), result['reason']))
            return 1 if result['verdict'] == 'repeat' else 0
        items = coverage(_send())
        if args.command == 'recent':
            for group in recent_stories(items):
                days = sorted({str(alaska_day(parse_time(i['at']))) for i in group['items']})
                head = re.sub(r'\s+', ' ', group['items'][0].get('text', ''))[:110]
                print('%s  %s' % (','.join(d[5:] for d in days), head))
            return 0
        if args.command == 'check':
            cand = {'text': args.headline + ' ' + args.text, 'entities': _split(args.entities),
                    'keywords': _split(args.keywords), 'sources': _split(args.sources)}
            result = judge(cand, items, edition=args.edition, pick=True)
            print(json.dumps(result, indent=1))
            return 1 if result['verdict'] == 'repeat' else 0
        if args.command == 'candidates':
            data = json.loads(Path(args.file).read_text())
            stories = data.get('stories', []) if isinstance(data, dict) else data
            report, repeats = [], 0
            for entry in stories:
                cand = {'text': _candidate_text(entry), 'entities': entry.get('entities'),
                        'keywords': entry.get('keywords'),
                        'sources': [(entry.get('primary_event') or {}).get('url')],
                        'major_development': entry.get('major_development')}
                result = judge(cand, items, edition=entry.get('edition_id'), pick=True)
                repeats += result['verdict'] == 'repeat'
                report.append({'id': entry.get('id'), 'headline': entry.get('headline'), **result})
                print('%-8s %s  %s' % (result['verdict'].upper(), entry.get('id') or '', result['reason'][:150]))
            if args.write:
                Path(args.write).write_text(json.dumps(report, indent=1) + '\n')
            lead = [r for r, e in zip(report, stories) if e.get('role') == 'lead']
            return 1 if any(r['verdict'] == 'repeat' for r in lead) or (not lead and repeats == len(stories)) else 0
        if args.command == 'manifest':
            sys.path.insert(0, str(Path(__file__).resolve().parent))
            import upload_post_rest as rest
            manifest = json.loads(Path(args.manifest).read_text())
            _, fields, _, _ = rest.build(manifest)
            publish_check(manifest, fields, args.receipt_dir, rest.transport)
            print('CLEAR')
            return 0
    except RuntimeError as error:
        print(str(error))
        return 1 if 'REPEAT' in str(error) else 2
    parser.print_help()
    return 2


# ---------------------------------------------------------------- self-test


def self_test():
    """Hermetic. Replays December 4th to 7th, 2026 from tests/fixtures/story_guard_history.json
    when present, and fixed synthetic cases always."""
    failures = []

    def expect(name, condition):
        if not condition:
            failures.append(name)

    now = datetime(2026, 12, 7, 21, 0, tzinfo=timezone.utc)
    items = [
        {'at': '2026-12-06T20:15:00+00:00', 'kind': 'live', 'platform': 'facebook', 'job_id': 'g1',
         'text': "Alaska isn't alone. Nine states elected governors who back a pause on new data centers. "
                 'Texas, Georgia, Ohio, Michigan, New Mexico and Alaska. Governor-elect Jonathan Kreiss-Tomkins '
                 'ran on a moratorium.'},
        {'at': '2026-12-06T18:00:00+00:00', 'kind': 'live', 'platform': 'linkedin', 'job_id': 'm1',
         'text': "77,540 trips to care, and the plan to automate them. Alaska's Medicaid approval RFP prints "
                 'the vendor automation incentive. Telligen was picked September 4th.'},
        {'at': '2026-12-07T00:03:00+00:00', 'kind': 'live', 'platform': 'threads', 'job_id': 'c1',
         'text': '"AI is coming after my job." That is ConocoPhillips Alaska CIO Randy John at the Alaska '
                 'Resources Conference AI panel.'},
        {'at': '2026-12-07T16:00:00+00:00', 'kind': 'live', 'platform': 'youtube', 'job_id': 'd1',
         'text': '$50,000 is the most a new memo asks to move for Anchorage police Skydio project engineering. '
                 'The drone rules came first: rooftop pods and a public dashboard.'},
        {'at': '2026-12-05T18:00:00+00:00', 'kind': 'live', 'platform': 'x', 'job_id': 'k1',
         'text': 'Alaska Fish and Game marked 107,527 caribou in 25 survey photos. An AI trained on those dots '
                 'counts within 0.1 percent.'},
    ]
    gov_x = {'text': "Nine incoming governors back a pause on new data centers. Alaska's is one of them. "
                     'Kreiss-Tomkins, Texas, Georgia, Ohio.'}
    r = judge(gov_x, items, when=datetime(2026, 12, 7, 16, 0, tzinfo=timezone.utc))
    expect('next-day governors X copy is a repeat', r['verdict'] == 'repeat')
    r = judge(gov_x, items, when=datetime(2026, 12, 6, 23, 0, tzinfo=timezone.utc))
    expect('same Alaska day copy passes at publish', r['verdict'] == 'clear')
    r = judge(gov_x, items, when=datetime(2026, 12, 6, 23, 0, tzinfo=timezone.utc), pick=True)
    expect('picking a story covered today is a repeat', r['verdict'] == 'repeat')
    med = {'text': 'An automatic denial that a person has to follow up on counts as a manual decision in '
                   "Alaska's Medicaid RFP. 77,540 travel authorizations, Telligen."}
    expect('next-day Medicaid X is a repeat', judge(med, items, when=now)['verdict'] == 'repeat')
    cop = {'text': "ConocoPhillips Alaska's tech chief to the state's resource industry: "
                   '"AI is coming after my job." Randy John.'}
    expect('next-day ConocoPhillips X is a repeat', judge(cop, items, when=now)['verdict'] == 'repeat')
    drone = {'text': '5 fields per mission are promised on a public dashboard for Anchorage police drones. '
                     'The memo asking for up to $50,000 names no site or Skydio pod count.'}
    expect('same-day drone X series passes', judge(drone, items, when=datetime(2026, 12, 8, 1, 15, tzinfo=timezone.utc))['verdict'] == 'clear')
    expect('next-day drone copy is a repeat', judge(drone, items, when=datetime(2026, 12, 8, 20, 0, tzinfo=timezone.utc))['verdict'] == 'repeat')
    expect('own edition rollout past midnight passes',
           judge(drone, items, when=datetime(2026, 12, 8, 12, 0, tzinfo=timezone.utc), own={'d1'})['verdict'] == 'clear')
    expect('own edition past the rollout is a repeat',
           judge(drone, items, when=datetime(2026, 12, 9, 2, 0, tzinfo=timezone.utc), own={'d1'})['verdict'] == 'repeat')
    ledger_own = items + [{'at': '2026-12-06T20:00:00Z', 'kind': 'ledger', 'edition': '2026-12-06',
                           'text': "Alaska Medicaid RFP 77,540 travel authorizations Telligen automation incentive"}]
    expect("an edition's own ledger line never blocks its next-day slot",
           judge(med, [i for i in ledger_own if i.get('job_id') != 'm1'], when=now, edition='2026-12-06')['verdict'] == 'clear')
    expect("another edition's ledger line still blocks",
           judge(med, [i for i in ledger_own if i.get('job_id') != 'm1'], when=now, edition='2026-12-07')['verdict'] == 'repeat')
    fresh = {'text': 'Petersburg Borough adopts a 90-day moratorium on cryptocurrency mining and names a task force.'}
    expect('a different story is clear', judge(fresh, items, when=now, pick=True)['verdict'] == 'clear')
    other_dc = {'text': 'Matanuska-Susitna Borough planning commission sets a hearing on the 6,800 acres conveyed to AIDEA.'}
    expect('a different data center story is clear', judge(other_dc, items, when=now, pick=True)['verdict'] == 'clear')
    old = {'text': 'Alaska Fish and Game marked 107,527 caribou in 25 aerial survey photos.'}
    expect('a story inside 7 days is a repeat', judge(old, items, when=now, pick=True)['verdict'] == 'repeat')
    expect('the same story after 7 days is clear',
           judge(old, items, when=datetime(2026, 12, 13, 21, 0, tzinfo=timezone.utc), pick=True)['verdict'] == 'clear')
    expect('the weekly roundup is exempt', judge(gov_x, items, when=now, edition='2026-12-11-weekly')['verdict'] == 'clear')
    major = dict(gov_x, major_development={'date': '2026-12-07', 'url': 'https://gov.alaska.gov/order/1',
                                           'what': 'Governor Kreiss-Tomkins signed an executive order pausing state data center leases',
                                           'why': 'the pause the story was about is now a signed order with legal force'})
    expect('a major new development passes, logged', judge(major, items, when=now)['verdict'] == 'override')
    stale = dict(major, major_development=dict(major['major_development'], date='2026-12-06'))
    expect('a development no newer than the coverage is refused', judge(stale, items, when=now)['verdict'] == 'repeat')
    expect('years are not figures', _norm_number('2026') is None and _norm_number('$24.7 million') == '24.7m')

    fixture = REPO / 'tests' / 'fixtures' / 'story_guard_history.json'
    if fixture.exists():
        data = json.loads(fixture.read_text())
        posts = data['posts']
        for case in data['repeats']:
            when = parse_time(case['at'])
            prior = [p for p in posts if p['at'] < case['at']]
            verdict = judge({'text': case['text']}, prior, when=when)['verdict']
            expect('fixture repeat caught: ' + case['name'], verdict == 'repeat')
        for case in data['distinct']:
            when = parse_time(case['at'])
            prior = [p for p in posts if p['at'] < case['at']]
            result = judge({'text': case['text']}, prior, when=when, pick=True)
            expect('fixture new story clear: %s %s' % (case['name'], [m['text'][:60] for m in result['matches']]),
                   result['verdict'] == 'clear')
    with __import__('tempfile').TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        hist = [{'profile_username': PROFILE, 'success': True, 'platform': 'facebook', 'post_title': i['text'],
                 'upload_timestamp': i['at'], 'job_id': i.get('job_id')} for i in items]
        hist.append({'profile_username': 'default', 'success': True, 'upload_timestamp': '2026-11-29T00:00:00Z'})
        (tmp / 'h.json').write_text(json.dumps({'result': {'history': hist}}))
        (tmp / 's.json').write_text(json.dumps({'scheduled_posts': []}))
        args = {'user': PROFILE, 'platforms': ['x'], 'title': cop['text'], 'scheduledDate': '2026-12-07T21:00:00Z'}
        r = oneoff_check(args, [tmp / 'h.json'], tmp / 's.json', now=now, repo=tmp)
        expect('one-off next-day ConocoPhillips X is a repeat', r['verdict'] == 'repeat')
        args = dict(args, title=fresh['text'])
        expect('one-off new story is clear', oneoff_check(args, [tmp / 'h.json'], tmp / 's.json', now=now,
                                                          repo=tmp)['verdict'] == 'clear')
        (tmp / 'short.json').write_text(json.dumps({'history': hist[:2]}))
        try:
            oneoff_check(args, [tmp / 'short.json'], tmp / 's.json', now=now, repo=tmp)
            expect('one-off refuses history that stops short of 7 days', False)
        except RuntimeError:
            pass
    if failures:
        print('FAIL\n  ' + '\n  '.join(failures))
        return 1
    print('story_guard self-test: ok')
    return 0


if __name__ == '__main__':
    sys.exit(main())
