#!/usr/bin/env python3
"""The Alaska film's one-change-at-a-time test loop (owner, December 8th, 2026).

config/film_tests.json holds the levers every run builds to, the active test, each edition's
arm and numbers, and the queue. This script, run once a day in Phase 8 of the film routine:

  1. stamps today's edition with the levers it was built to (checked against its storyboard),
  2. finds each tracked edition's Instagram and TikTok request_id in the durable social state,
  3. reads Upload-Post's stored post analytics ONE time (the free cached read, never X, never a
     live per-post read) and keeps, per edition and platform, the reading nearest 48 hours,
  4. decides the active test once it has enough films, keeps or reverts the lever, and moves the
     next queued test up.

No model call, no paid read, no new automation. Cost per film is unchanged.

  python3 scripts/film_scorecard.py run --edition 2026-12-08   # the daily Phase 8 step
  python3 scripts/film_scorecard.py status                     # one-line summary, no reads
  python3 scripts/film_scorecard.py run --edition D --cached FILE --no-state   # offline/tests
"""
import argparse
import json
import statistics
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TESTS = ROOT / 'config' / 'film_tests.json'
REPOSITORY = 'Talonsturgill/alaska-ai-weekly'
PROFILE = 'alaska_ai'
PLATFORMS = ('instagram', 'tiktok')
FIELDS = {
    'instagram': ('views', 'reels_skip_rate', 'avg_watch_seconds', 'reach'),
    'tiktok': ('views', 'avg_watch_seconds', 'average_time_watched', 'new_followers', 'reach'),
}


def parse_time(value):
    if not value:
        return None
    text = str(value).replace('Z', '+00:00')
    try:
        moment = datetime.fromisoformat(text)
    except ValueError:
        return None
    return moment if moment.tzinfo else moment.replace(tzinfo=timezone.utc)


def load(path=TESTS):
    return json.loads(Path(path).read_text())


def save(data, path=TESTS):
    Path(path).write_text(json.dumps(data, indent=1, ensure_ascii=False) + '\n')


# ---------------------------------------------------------------- stamping

def stamp(data, edition, storyboard=None):
    """Record the levers today's film was built to. Refuses when the storyboard says otherwise."""
    levers = dict(data['levers'])
    if storyboard is not None and Path(storyboard).exists():
        hook = (json.loads(Path(storyboard).read_text()).get('hook') or {})
        declared = str(hook.get('arm', '')).strip()
        if declared != levers['hook_headline']:
            raise SystemExit('film_scorecard: %s storyboard declares hook.arm %r but the lever is %r'
                             % (edition, declared, levers['hook_headline']))
    entry = data['editions'].setdefault(edition, {'levers': levers, 'request_ids': {}, 'readings': {}})
    entry['levers'] = levers
    active = data.get('active') or {}
    if active and levers.get(active['lever']) == active['arm'] and not active.get('started'):
        active['started'] = edition
    return entry


# ---------------------------------------------------------------- request ids

def ids_from_records(records):
    """edition -> {platform: request_id} for feed films (not Stories) from the social state."""
    found = {}
    for entry in records:
        ident = entry.get('identity') or {}
        result = entry.get('result') or {}
        rid = result.get('request_id')
        if ident.get('placement') != 'feed' or ident.get('platform') not in PLATFORMS or not rid:
            continue
        found.setdefault(ident.get('edition_id'), {})[ident['platform']] = rid
    return found


def fill_ids(data, records):
    found = ids_from_records(records)
    for edition, entry in data['editions'].items():
        for platform, rid in found.get(edition, {}).items():
            entry['request_ids'].setdefault(platform, rid)


def state_records():
    sys.path.insert(0, str(ROOT / 'scripts'))
    from upload_post_state import GitState
    return GitState(ROOT, REPOSITORY).records()


# ---------------------------------------------------------------- readings

def cached_rows(since):
    """Every stored analytics row for the profile since `since`: the free cached read."""
    sys.path.insert(0, str(ROOT / 'scripts'))
    import upload_post_rest
    rows, cursor = [], None
    for _ in range(10):
        query = 'user=%s&limit=200&since=%s' % (PROFILE, since)
        if cursor:
            query += '&cursor=' + ''.join(c for c in cursor if c.isalnum() or c in '_=-')
        status, body = upload_post_rest.transport('/uploadposts/post-analytics/cached?' + query)
        if not 200 <= status < 300:
            print('film_scorecard: cached analytics read failed with HTTP %d, numbers not refreshed' % status)
            break
        body = body.get('data', body) if isinstance(body, dict) else {}
        rows.extend(body.get('posts', []))
        cursor = body.get('next_cursor')
        if not (body.get('has_more') and cursor):
            break
    return rows


def reading_of(row):
    platform = row.get('platform')
    metrics = row.get('metrics') or {}
    published = parse_time(row.get('upload_timestamp'))
    captured = parse_time(row.get('captured_at'))
    if platform not in PLATFORMS or not published or not captured:
        return None
    out = {'age_h': round((captured - published).total_seconds() / 3600, 1), 'source': 'upload-post cached'}
    for field in FIELDS[platform]:
        value = metrics.get(field)
        if isinstance(value, (int, float)) and not isinstance(value, bool):
            out[field] = value
    if platform == 'tiktok':
        if 'average_time_watched' in out:
            out['avg_watch_seconds'] = out.pop('average_time_watched')
        if 'new_followers' in out:
            out['follows'] = out.pop('new_followers')
    return out if 'views' in out else None


def better(new, old, rule):
    """Prefer a reading inside the window and nearest the target age."""
    low, high = rule['window_h']
    target = rule['target_age_h']
    if not low <= new['age_h'] <= high:
        return False
    if old is None or not low <= old.get('age_h', -1) <= high:
        return True
    return abs(new['age_h'] - target) < abs(old['age_h'] - target)


def fill_readings(data, rows):
    by_rid = {}
    for row in rows:
        if row.get('request_id'):
            by_rid.setdefault((row['request_id'], row.get('platform')), []).append(row)
    changed = 0
    for entry in data['editions'].values():
        for platform, rid in entry['request_ids'].items():
            for row in by_rid.get((rid, platform), []):
                new = reading_of(row)
                if new and better(new, entry['readings'].get(platform), data['rule']):
                    entry['readings'][platform] = new
                    changed += 1
    return changed


# ---------------------------------------------------------------- deciding

def in_window(reading, rule):
    return reading is not None and rule['window_h'][0] <= reading.get('age_h', -1) <= rule['window_h'][1]


def sample(data, editions):
    rule = data['rule']
    skips, views = [], []
    for edition in editions:
        reading = data['editions'].get(edition, {}).get('readings', {}).get('instagram')
        if in_window(reading, rule) and 'reels_skip_rate' in reading:
            skips.append(reading['reels_skip_rate'])
            views.append(reading['views'])
    return skips, views


def arm_editions(data):
    active = data['active']
    return sorted(e for e, entry in data['editions'].items()
                  if entry['levers'].get(active['lever']) == active['arm']
                  and active.get('started') and e >= active['started'])


def decide(data, today=None):
    """Returns (verdict, line). verdict is None while the test still needs films."""
    active = data.get('active')
    if not active:
        return None, 'no film test active'
    rule = data['rule']
    base_skip, base_views = sample(data, active['baseline'])
    arm_skip, arm_views = sample(data, arm_editions(data))
    have = '%s: %d of %d films measured (baseline %d)' % (
        active['arm'], len(arm_skip), rule['films_needed'], len(base_skip))
    if len(arm_skip) < rule['films_needed'] or len(base_skip) < rule['baseline_needed']:
        return None, 'film test %s=%s running, %s' % (active['lever'], active['arm'], have)
    b_skip, a_skip = statistics.median(base_skip), statistics.median(arm_skip)
    b_views, a_views = statistics.median(base_views), statistics.median(arm_views)
    worse = a_skip - b_skip >= rule['min_skip_gain_points'] or a_views < rule['min_views_ratio'] * b_views
    better_ = b_skip - a_skip >= rule['min_skip_gain_points'] and a_views >= rule['min_views_ratio'] * b_views
    if worse:
        verdict = 'revert'
    elif better_:
        verdict = 'keep'
    else:
        verdict = 'keep' if rule.get('on_tie') == 'keep' else 'revert'
    line = ('film test %s=%s %s: Instagram skip %.1f%% vs %.1f%% baseline, views %d vs %d (medians, '
            '%d films vs %d)' % (active['lever'], active['arm'], verdict.upper(), a_skip, b_skip,
                                 a_views, b_views, len(arm_skip), len(base_skip)))
    return verdict, line


def apply(data, verdict, line, today):
    active = data['active']
    if verdict == 'revert':
        data['levers'][active['lever']] = active['control']
    data['history'].append({'lever': active['lever'], 'arm': active['arm'], 'control': active['control'],
                            'verdict': verdict, 'decided': today, 'result': line,
                            'editions': arm_editions(data)})
    data['active'] = None
    for i, item in enumerate(data.get('queue', [])):
        if not item.get('needs_code'):
            nxt = data['queue'].pop(i)
            data['active'] = {'lever': nxt['lever'], 'control': data['levers'].get(nxt['lever']),
                              'arm': nxt['arm'], 'started': None, 'why': nxt.get('why', ''),
                              'baseline': arm_editions_for(data, data['levers'].get(nxt['lever']), nxt['lever'])}
            data['levers'][nxt['lever']] = nxt['arm']
            break


def arm_editions_for(data, value, lever):
    return sorted(e for e, entry in data['editions'].items() if entry['levers'].get(lever) == value)[-5:]


# ---------------------------------------------------------------- CLI

def run(args):
    data = load(args.tests)
    if args.edition:
        storyboard = args.storyboard or next(
            (c for c in (ROOT / 'runs' / args.edition / 'storyboard.json',
                         ROOT / 'out' / 'dispatch' / 'storyboard.json') if c.exists()), None)
        stamp(data, args.edition, storyboard)
    if not args.no_state:
        try:
            fill_ids(data, state_records())
        except Exception as exc:  # the state branch is read only; a failure only delays numbers
            print('film_scorecard: social state not read (%s), request ids not refreshed' % type(exc).__name__)
    if args.cached:
        rows = json.loads(Path(args.cached).read_text())
        rows = rows.get('posts', rows) if isinstance(rows, dict) else rows
    else:
        since = (datetime.now(timezone.utc) - timedelta(days=14)).strftime('%Y-%m-%d')
        rows = cached_rows(since)
    fill_readings(data, rows)
    verdict, line = decide(data)
    if verdict:
        apply(data, verdict, line, args.edition or datetime.now(timezone.utc).strftime('%Y-%m-%d'))
        if data.get('queue') and not data.get('active'):
            line += '; next queued test needs its check built, queued for the machine pass'
    save(data, args.tests)
    print(line)
    return 0


def status(args):
    print(decide(load(args.tests))[1])
    return 0


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--tests', default=str(TESTS))
    sub = parser.add_subparsers(dest='command', required=True)
    r = sub.add_parser('run')
    r.add_argument('--edition')
    r.add_argument('--storyboard')
    r.add_argument('--cached', help='a stored analytics JSON file instead of the live cached read')
    r.add_argument('--no-state', action='store_true', help='skip reading request ids from the social state')
    sub.add_parser('status')
    args = parser.parse_args(argv)
    return run(args) if args.command == 'run' else status(args)


if __name__ == '__main__':
    sys.exit(main())
