#!/usr/bin/env python3
"""Alaska AI posting windows (owner, December 2nd, 2026).

Every Alaska AI post goes out in its platform's best daily window in Alaska time
(America/Anchorage), every day including weekends, instead of the moment a run finishes.
The routines fire around 8 to 9 PM Alaska time and used to publish between about 10 PM and
1 AM, when almost nobody is on LinkedIn, Instagram or X.

`upload_post_rest.py` calls `plan()` for every Alaska upload and sends the returned UTC
time as Upload-Post `scheduled_date`. Manifests never carry a time of their own, so a
routine cannot forget the schedule. This file is shared by alaskaaicarousels and
alaska-ai-weekly. Keep both copies identical.

Times are local Alaska wall-clock times, (weekday, weekend). Each routine has its own slot
so two posts never land on the same platform at once:
  video     the daily film (alaska-ai-weekly)
  carousel  the daily deck (alaskaaicarousels)
  news      an agency-find story (alaskaaicarousels, manifest "slot": "news")
  news_2    a second agency-find story the same day ("slot": "news_2")
Stories follow their platform's feed slot, one minute apart per segment, in order.

Evidence, read December 2nd, 2026 (Upload-Post get_best_times for profile alaska_ai in
America/Anchorage, plus Buffer's 2026 per-platform studies and Sprout Social 2026):
  instagram  own followers online peak 9 AM to 6 PM, top at noon (27 days).      high
  tiktok     own followers online top at 7 PM, then 3 to 4 PM and 10 AM.          high
  facebook   own post engagement best at 7 PM and 9 to 10 AM (98 posts).          moderate
  youtube    own engagement best 3 to 7 AM and 1 PM (46 posts, thin per hour).    moderate
  x          Buffer 2026, 9 AM ranks first on six of seven days.                 high (9 AM)
  linkedin   Sprout 11 AM to 5 PM midweek, Buffer Sat 9 AM. Own data unusable,   moderate weekdays,
             nearly every past post went out near 11 PM.                         low weekends
  threads    Buffer 2026, 9 AM to noon. Owner asked for mornings, every day.     moderate
  bluesky    Buffer 2026, evenings (Sat 5 PM best).                              low
  pinterest  Sprout 2026, 10 AM to 1 PM midweek.                                 low
  telegram   Popsters 2026, late afternoon.                                      low
  discord    no published study.                                                 unknown
Most followers outside Alaska live in the Lower 48 (Instagram, December 2026), so slots
also avoid late evening Eastern time where the evidence allows.
"""
import argparse
from datetime import date, datetime, time, timedelta, timezone
import json
import sys

ZONE = 'America/Anchorage'
ROUTINES = ('video', 'carousel', 'news', 'news_2')
# platform -> routine -> (weekday HH:MM, weekend HH:MM), Alaska local time.
WINDOWS = {
    'linkedin':  {'carousel': ('11:30', '09:00'), 'video': ('14:00', '10:30'), 'news': ('16:00', '12:00')},
    'facebook':  {'video': ('09:00', '09:00'), 'carousel': ('19:00', '19:00'), 'news': ('13:00', '13:00')},
    'instagram': {'video': ('12:00', '12:00'), 'carousel': ('17:00', '17:00'), 'news': ('10:00', '10:00')},
    'tiktok':    {'video': ('15:00', '15:00'), 'carousel': ('19:00', '19:00'), 'news': ('10:00', '10:00')},
    'youtube':   {'video': ('07:00', '08:00'), 'carousel': ('13:00', '13:00'), 'news': ('16:00', '16:00')},
    'x':         {'video': ('09:00', '09:00'), 'carousel': ('12:00', '12:00'), 'news': ('15:00', '15:00')},
    'threads':   {'carousel': ('08:00', '09:00'), 'video': ('10:00', '10:30'), 'news': ('11:30', '12:00')},
    'bluesky':   {'video': ('17:00', '17:00'), 'carousel': ('15:00', '15:00'), 'news': ('13:00', '13:00')},
    'pinterest': {'video': ('11:00', '11:00'), 'carousel': ('12:00', '12:00'), 'news': ('10:00', '10:00')},
    'telegram':  {'video': ('13:00', '13:00'), 'carousel': ('09:00', '09:00'), 'news': ('15:00', '15:00')},
    'discord':   {'video': ('14:00', '14:00'), 'carousel': ('10:00', '10:00'), 'news': ('16:00', '16:00')},
}
CONFIDENCE = {'instagram': 'high', 'tiktok': 'high', 'facebook': 'moderate', 'youtube': 'moderate',
              'x': 'high', 'linkedin': 'moderate weekdays, low weekends', 'threads': 'moderate',
              'bluesky': 'low', 'pinterest': 'low', 'telegram': 'low', 'discord': 'unknown'}
NEWS_2_DELAY = timedelta(minutes=150)  # a second agency story the same day waits 2.5 hours
LEAD = timedelta(minutes=30)           # Upload-Post needs a future time; uploads can take minutes
# A run that missed today's slot posts at once between 6 AM and 6 PM Alaska time. After 6 PM a
# finished edition belongs to tomorrow: the routines fire about 8 to 9 PM, and a quick run must
# not post at 8:45 PM just because the afternoon slots have passed.
DAY_START, DAY_END = 6, 18


def _sunday_of(year, month, nth):
    first = date(year, month, 1)
    return first + timedelta(days=(6 - first.weekday()) % 7 + 7 * (nth - 1))


def _offset(local_date):
    """US Alaska rule without tzdata: AKDT (UTC-8) from the second Sunday of March to the first
    Sunday of November, otherwise AKST (UTC-9). Used only when zoneinfo is unavailable."""
    start, end = _sunday_of(local_date.year, 3, 2), _sunday_of(local_date.year, 11, 1)
    return timedelta(hours=-8 if start <= local_date < end else -9)


def _zone():
    try:
        from zoneinfo import ZoneInfo
        return ZoneInfo(ZONE)
    except Exception:  # pragma: no cover - depends on the runtime's tzdata
        return None


def to_local(moment):
    zone = _zone()
    if zone is not None:
        return moment.astimezone(zone)
    utc = moment.astimezone(timezone.utc)
    offset = _offset((utc - timedelta(hours=9)).date())
    return utc.astimezone(timezone(offset))


def local_to_utc(local_date, hhmm):
    hour, minute = (int(part) for part in hhmm.split(':'))
    naive = datetime.combine(local_date, time(hour, minute))
    zone = _zone()
    if zone is not None:
        return naive.replace(tzinfo=zone).astimezone(timezone.utc)
    return (naive - _offset(local_date)).replace(tzinfo=timezone.utc)


def slot_on(local_date, platform, routine):
    """UTC time of this platform/routine slot on one Alaska calendar date."""
    base = 'news' if routine == 'news_2' else routine
    weekday, weekend = WINDOWS[platform][base]
    moment = local_to_utc(local_date, weekend if local_date.weekday() >= 5 else weekday)
    return moment + (NEWS_2_DELAY if routine == 'news_2' else timedelta(0))


def plan(platform, routine, placement='feed', segment_index=0, now=None):
    """Return {'scheduled_date': '<UTC ISO>Z'} or {} for immediate posting, plus the reason.

    The next slot at least LEAD away wins. A run that finished after today's slot posts at once
    while it is still daytime in Alaska (6 AM to 6 PM), so a late edition is not pushed into
    tomorrow's slot where the next edition will post. Evenings and nights wait for the next slot.
    """
    if platform not in WINDOWS:
        raise ValueError('no posting window for platform ' + str(platform))
    if routine not in ROUTINES:
        raise ValueError('unknown posting routine ' + str(routine))
    now = (now or datetime.now(timezone.utc)).astimezone(timezone.utc)
    local = to_local(now)
    today = local.date()
    stagger = timedelta(minutes=segment_index + 1) if placement == 'story' else timedelta(0)
    candidates = [slot_on(today + timedelta(days=n), platform, routine) + stagger for n in (-1, 0, 1, 2)]
    nxt = min(moment for moment in candidates if moment >= now + LEAD)
    nxt_local_date = to_local(nxt).date()
    todays = slot_on(today, platform, routine) + stagger
    missed_today = todays < now + LEAD and nxt_local_date > today
    if missed_today and DAY_START <= local.hour < DAY_END:
        return {'scheduled_date': None, 'reason': 'missed today\'s %s slot, posting now in daytime' % platform}
    return {'scheduled_date': nxt.strftime('%Y-%m-%dT%H:%M:%SZ'),
            'local': to_local(nxt).strftime('%a %Y-%m-%d %H:%M %Z'),
            'reason': 'next %s %s window' % (platform, routine)}


def table():
    rows = []
    for platform, slots in WINDOWS.items():
        for routine, (weekday, weekend) in slots.items():
            rows.append({'platform': platform, 'routine': routine, 'weekday': weekday,
                         'weekend': weekend, 'confidence': CONFIDENCE[platform]})
    return rows


def main():
    parser = argparse.ArgumentParser(description='Print Alaska AI posting windows (read-only).')
    parser.add_argument('--routine', choices=ROUTINES)
    parser.add_argument('--now', help='UTC ISO time to plan from, default now')
    args = parser.parse_args()
    if not args.routine:
        print(json.dumps({'timezone': ZONE, 'windows': table()}, indent=1))
        return 0
    now = datetime.fromisoformat(args.now.replace('Z', '+00:00')) if args.now else None
    print(json.dumps({platform: plan(platform, args.routine, now=now) for platform in WINDOWS}, indent=1))
    return 0


if __name__ == '__main__':
    sys.exit(main())
