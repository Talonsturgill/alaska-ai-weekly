#!/usr/bin/env python3
"""Alaska AI X series (owner, December 2nd, 2026).

X is built for volume, and the profile may publish 10 X posts in a rolling 24 hours. One post a
day per routine left most of that unused. So each daily routine now turns its story into a short
series of distinct X posts, scheduled through Upload-Post in one run, each at its own time.

Segment 0 is the routine's anchor post (the film or the deck) in its `post_windows.py` X slot.
Segments 1 to 3 are the series posts below. Every series post is a standalone post with its own
text and its own angle on the same story, never a thread reply and never a reworded copy.

Evidence, read December 2nd, 2026:
  - X's open-source ranker (xai-org/x-algorithm, Author Diversity Scorer) halves the score of
    each further post from one author inside one feed session, floor 0.25. Posts are spaced at
    least 75 minutes apart so each one meets a fresh session.                    high / moderate
  - The ranker keeps only the best post of a conversation branch, so a thread is judged by its
    first post. A thread also spends one cap post per tweet. Series posts are standalone.  moderate
  - Buffer, March 2026, X median engagement by format: text 3.56%, image 3.40%,
    video 2.96%, link 2.25%. Series posts are text or one image, never a link.      high
  - Buffer 2026: weekdays 9 to 11 AM local are strongest. Sprout 2026: noon to 6 PM. Most
    followers outside Alaska live in the Lower 48, so the day runs 6:30 AM to 5:30 PM Alaska
    time (10:30 AM to 9:30 PM Eastern).                                           high
  - X's ranker weighs a reply 10 times a like, so one post a day ends on a real question.  high

Budget per Alaska day: film 3, deck 4, agency stories up to 2 single posts, total 9 of 10, so
one post of headroom always remains. Once a week (Friday, Alaska time) the weekly roundup adds one
single post at 6:45 PM (scripts/post_windows.py "roundup"), which uses that headroom. Agency stories
count scheduled X receipts in the social state, so a later agency story holds its X post rather
than pass the cap. Because every routine posts at the same clock times every
day, any rolling 24 hours holds at most one day's series.

This file is shared by alaskaaicarousels and alaska-ai-weekly. Keep both copies identical.
"""
import argparse
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import re
import sys

import post_windows

# routine -> segment -> (Alaska time, media kinds allowed, what the post is)
SERIES = {
    'video': {
        1: ('06:30', ('text',), 'hook: the single sharpest fact or number of the film, as text'),
        2: ('16:15', ('text',), 'local angle: what it means for Alaskans, ending on one real question'),
    },
    'carousel': {
        1: ('07:45', ('photos',), 'one slide: the most striking single slide, with its own line'),
        2: ('10:30', ('text',), 'number: the deck\'s hardest figure and the one fact that explains it'),
        3: ('13:30', ('photos',), 'second slide: another strong slide, a different fact from segment 1'),
    },
}
DAILY_X_BUDGET = 10          # Upload-Post per-profile X cap, rolling 24 hours (Basic plan)
HEADROOM = 1                 # never plan the last post
PLANNED = {'video': 1 + len(SERIES['video']), 'carousel': 1 + len(SERIES['carousel']), 'news': 2}
MIN_GAP = timedelta(minutes=75)
SIMILARITY_LIMIT = 0.5       # word overlap between two posts of one day
WORD = re.compile(r"[a-z0-9']+")
STOP = set('a an and are as at be by for from has have in is it its of on or that the this to was '
           'were will with alaska alaskan alaskans ai'.split())


def series_kinds(routine, segment):
    return SERIES[routine][segment][1]


def plan(routine, segment, now=None):
    """UTC scheduled time for one series post, or raise when it should be skipped.

    The routines run around 8 to 9 PM Alaska time, so the next slot is tomorrow's. A run that
    finishes during the Alaska day after a series slot has passed skips that post rather than
    posting it at once next to the anchor, or tomorrow on top of the next edition's series.
    """
    if routine not in SERIES or segment not in SERIES[routine]:
        raise ValueError('no X series slot %s for routine %s' % (segment, routine))
    hhmm = SERIES[routine][segment][0]
    now = (now or datetime.now(timezone.utc)).astimezone(timezone.utc)
    local = post_windows.to_local(now)
    today = local.date()
    candidates = [post_windows.local_to_utc(today + timedelta(days=n), hhmm) for n in (0, 1, 2)]
    nxt = min(moment for moment in candidates if moment >= now + post_windows.LEAD)
    missed_today = candidates[0] < now + post_windows.LEAD and post_windows.to_local(nxt).date() > today
    if missed_today and post_windows.DAY_START <= local.hour < post_windows.DAY_END:
        raise ValueError('X series slot %s already passed today; skip this post, never post it late'
                         % hhmm)
    return {'scheduled_date': nxt.strftime('%Y-%m-%dT%H:%M:%SZ'),
            'local': post_windows.to_local(nxt).strftime('%a %Y-%m-%d %H:%M %Z'),
            'reason': 'X series %s segment %d' % (routine, segment)}


def _words(text):
    return {w for w in WORD.findall(text.lower()) if w not in STOP and len(w) > 2}


def similarity(a, b):
    left, right = _words(a), _words(b)
    if not left or not right:
        return 0.0
    return len(left & right) / min(len(left), len(right))


def check(manifests):
    """Problems with one routine's X posts for one edition, before any of them is uploaded."""
    problems = []
    xs = [m for m in manifests if isinstance(m, dict) and m.get('platform') == 'x']
    if not xs:
        return ['no X manifests given']
    editions = {m.get('edition_id') for m in xs}
    if len(editions) != 1:
        problems.append('X manifests belong to more than one edition')
    segments = [m.get('segment_index') for m in xs]
    if len(set(segments)) != len(segments):
        problems.append('two X manifests share a segment index')
    if 0 not in segments:
        problems.append('the anchor X post (segment 0) is missing')
    for m in xs:
        if m.get('options', {}).get('x_thread_image_layout'):
            problems.append('segment %s uses a thread layout; every Alaska X post is one post'
                            % m.get('segment_index'))
        if m.get('media_type') == 'photos' and len(m.get('media', [])) > 4:
            problems.append('segment %s carries more than 4 images' % m.get('segment_index'))
    for i, a in enumerate(xs):
        for b in xs[i + 1:]:
            score = similarity(a.get('title', ''), b.get('title', ''))
            if score >= SIMILARITY_LIMIT:
                problems.append('segments %s and %s read alike (%.0f%% shared words); write a new angle'
                                % (a.get('segment_index'), b.get('segment_index'), 100 * score))
        first = (a.get('title') or '').strip().splitlines()[:1]
        for b in xs[i + 1:]:
            if first and first == (b.get('title') or '').strip().splitlines()[:1]:
                problems.append('segments %s and %s open with the same line'
                                % (a.get('segment_index'), b.get('segment_index')))
    return problems


def table():
    rows = []
    for routine, segments in SERIES.items():
        for segment, (hhmm, kinds, what) in segments.items():
            rows.append({'routine': routine, 'segment': segment, 'alaska_time': hhmm,
                         'media': list(kinds), 'post': what})
    return rows


def main():
    parser = argparse.ArgumentParser(description='Alaska AI X series: slots and pre-upload check (read-only).')
    sub = parser.add_subparsers(dest='command', required=True)
    sub.add_parser('table')
    when = sub.add_parser('plan')
    when.add_argument('--routine', required=True, choices=SERIES)
    when.add_argument('--now', help='UTC ISO time to plan from, default now')
    test = sub.add_parser('check', help='check one edition\'s X manifests together before uploading any')
    test.add_argument('manifests', nargs='+')
    args = parser.parse_args()
    if args.command == 'table':
        print(json.dumps({'timezone': post_windows.ZONE, 'budget': DAILY_X_BUDGET,
                          'planned': PLANNED, 'series': table()}, indent=1))
        return 0
    if args.command == 'plan':
        now = datetime.fromisoformat(args.now.replace('Z', '+00:00')) if args.now else None
        out = {}
        for segment in SERIES[args.routine]:
            try:
                out[segment] = plan(args.routine, segment, now)
            except ValueError as error:
                out[segment] = {'skip': str(error)}
        print(json.dumps(out, indent=1))
        return 0
    problems = check([json.loads(Path(p).read_text()) for p in args.manifests])
    print(json.dumps({'ok': not problems, 'problems': problems}, indent=1))
    return 0 if not problems else 2


if __name__ == '__main__':
    sys.exit(main())
