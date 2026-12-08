#!/usr/bin/env python3
"""Read every Alaska post back after it goes out, and fix the ones that break a caption rule.

The owner, December 6th, 2026: "Are you not checking them before they go? Are you not looking
at them after they go out?" and, December 2nd, 2026: "if they find something broken, then I
want it fixed." scripts/caption_gate.py checks every caption before it reaches Upload-Post.
This script is the second half. It reads what is actually live (Upload-Post history,
post_caption) and what is still waiting to publish (the schedule), runs the same gate in
rewrite mode, and fixes what it can:

- a live LinkedIn, Facebook, X or Telegram post is edited in place (POST /uploadposts/posts/edit)
- a source line taken off a live LinkedIn post goes into a comment on that post, once
  (POST /uploadposts/comments/create), after reading the post's comments so it never repeats
- a scheduled post's text is fixed before it publishes (PATCH /uploadposts/schedule/<job_id>);
  a LinkedIn source moved off a scheduled post is kept in the ledger and commented once the
  post is live, since a pending post's first comment cannot be edited
- Instagram, TikTok, Threads, Bluesky and Pinterest posts cannot be edited after they publish,
  so a broken one is reported in the run report, with what is wrong, for the routine to fix
  at its source (the writer or the manifest) before the next post

Every action is written to ledger/caption_audit.json and printed, so the run report says what
was fixed. Nothing here posts anything new except the LinkedIn source comment.

Usage (the routine runs it after each publish phase, see prompts/routine_instructions.md):
  python3 scripts/caption_audit.py run [--hours 30] [--dry-run] [--skip POST_OR_JOB_ID ...]
  python3 scripts/caption_audit.py --self-test

This file must stay identical in Talonsturgill/alaskaaicarousels and
Talonsturgill/alaska-ai-weekly. Authentication is injected by Claude cloud Network secrets
for api.upload-post.com.
"""
import argparse
import json
import re
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO / 'scripts'))
import caption_gate  # noqa: E402

BASE = 'https://api.upload-post.com/api'
USER = 'alaska_ai'
LEDGER = REPO / 'ledger' / 'caption_audit.json'
# The field each network takes for new text on POST /uploadposts/posts/edit.
EDIT_FIELD = {'linkedin': 'commentary', 'facebook': 'message', 'x': 'text', 'telegram': 'text'}
KINDS = {'photo': 'photos', 'photos': 'photos', 'image': 'photos', 'carousel': 'photos',
         'video': 'video', 'reel': 'video', 'document': 'document', 'text': 'text'}
# Fields the gate holds to the short-field rules only (a title, a pin headline).
SHORT = {'tiktok', 'pinterest', 'youtube'}


def transport(path, method='GET', body=None):
    """One curl call. Never follows redirects, never retries a write, never prints headers."""
    args = ['curl', '--disable', '--silent', '--show-error', '--retry', '0', '--connect-timeout', '30',
            '--max-time', '60', '--proto', '=https', '--header', 'Accept: application/json',
            '--write-out', '\n%{http_code}', '--request', method]
    if body is not None:
        args += ['--header', 'Content-Type: application/json', '--data-binary', json.dumps(body)]
    args.append(BASE + path)
    result = subprocess.run(args, capture_output=True, text=True, timeout=70, check=False)
    if result.returncode:
        raise RuntimeError('transport failed with curl exit %d' % result.returncode)
    raw, status = result.stdout.rsplit('\n', 1)
    try:
        return int(status), json.loads(raw)
    except ValueError:
        return int(status), {'error': 'non-JSON response'}


def parse_time(value):
    if not value:
        return None
    value = str(value).replace('Z', '+00:00')
    try:
        when = datetime.fromisoformat(value)
    except ValueError:
        return None
    return when if when.tzinfo else when.replace(tzinfo=timezone.utc)


def load_ledger():
    if LEDGER.exists():
        return json.loads(LEDGER.read_text())
    return {'_spec': 'Caption fixes made after publishing. Written only by scripts/caption_audit.py.',
            'actions': [], 'pending_comments': {}}


def save_ledger(ledger):
    LEDGER.parent.mkdir(parents=True, exist_ok=True)
    ledger['actions'] = ledger['actions'][-500:]
    LEDGER.write_text(json.dumps(ledger, indent=1, ensure_ascii=False) + '\n')


def is_story(platform, media_type, caption):
    """Instagram and Facebook stories carry no caption or a short label (the film's 3-part
    Stories read like "Dottie and the Rock"). They are not posts and have no caption rules."""
    text = (caption or '').strip()
    if not text:
        return True
    return platform in ('instagram', 'facebook') and len(text) < 60 and '\n' not in text


def check(platform, text, kind):
    allow = platform in SHORT
    return caption_gate.review(platform, text, kind=kind, rewrite=True, allow_short=allow)


def history(send, since, pages=6):
    posts = []
    for page in range(1, pages + 1):
        status, data = send('/uploadposts/history?page=%d&limit=100' % page)
        if status != 200:
            raise RuntimeError('history read failed, HTTP %d' % status)
        items = data.get('history') or data.get('items') or data.get('posts') or []
        if not items:
            break
        posts += items
        oldest = min((parse_time(i.get('upload_timestamp')) for i in items
                      if parse_time(i.get('upload_timestamp'))), default=None)
        if oldest and oldest < since:
            break
    return posts


def comment_once(send, post_id, lines, act):
    """Add the moved sources to the LinkedIn post as a comment, unless a comment has them."""
    status, data = send('/uploadposts/comments?user=%s&platform=linkedin&post_id=%s' % (USER, post_id))
    existing = json.dumps(data) if status == 200 else ''
    if status != 200:
        act('comment-skipped', note='could not read the post comments, HTTP %d' % status)
        return False
    add = [line for line in lines if line not in existing
           and not (caption_gate.URL.fullmatch(line.strip()) and 'alaskaaihq.com' in existing)]
    if not add:
        return True
    status, data = send('/uploadposts/comments/create', 'POST',
                        {'platform': 'linkedin', 'user': USER, 'post_id': post_id, 'message': '\n'.join(add)})
    ok = status == 200 and data.get('success', True) is not False
    act('comment' if ok else 'comment-failed', note='\n'.join(add) if ok else 'HTTP %d %s' % (status, data))
    return ok


def media(send, platform):
    """The profile's recent live posts on one network, newest first ([] when unreadable)."""
    status, data = send('/uploadposts/media?user=%s&platform=%s&limit=100' % (USER, platform))
    return data.get('media') or [] if status == 200 and isinstance(data, dict) else []


def facebook_post(send, caption, media_id):
    """The Page post id (PAGEID_POSTID) behind a Facebook upload, matched by its caption."""
    want = (caption or '').strip()
    for item in media(send, 'facebook'):
        pid = str(item.get('id') or '')
        if pid.endswith('_' + media_id) or (want and (item.get('caption') or '').strip() == want):
            return pid
    return None


def live_caption(send, platform, post_id):
    """Read the post back after an edit. None when the network can't be read back here."""
    if platform not in ('linkedin', 'facebook'):
        return None
    for item in media(send, platform):
        if str(item.get('id')) == post_id:
            return item.get('caption') or ''
    return None


LI_HASHTAG = re.compile(r'\{hashtag\|\\?#\|([^}]*)\}')
LI_ESCAPE = re.compile(r'\\([\\()*_#\[\]{}|<>~@])')


def plain_linkedin(text):
    """LinkedIn's read-back as the text we send: {hashtag|\\#|X} is #X, and \\( is (."""
    return LI_ESCAPE.sub(r'\1', LI_HASHTAG.sub(r'#\1', text or ''))


def live_lookup(send, cache, platform, post_id, caption):
    """The post as it reads on the network now: (id, caption), or (None, None) when not seen.

    History keeps the caption as first sent, so a post that was fixed later still reads broken
    there (found Dec 7th, 2026: two LinkedIn posts fixed on Dec 6th were flagged again). Judge
    LinkedIn and Facebook by what is live."""
    if platform not in ('linkedin', 'facebook'):
        return None, None
    if platform not in cache:
        cache[platform] = media(send, platform)
    want = (caption or '').strip()
    for item in cache[platform]:
        pid = str(item.get('id') or '')
        if pid == post_id or (platform == 'facebook' and (
                pid.endswith('_' + post_id) or (want and (item.get('caption') or '').strip() == want))):
            text = item.get('caption') or ''
            return pid, plain_linkedin(text) if platform == 'linkedin' else text
    return None, None


def audit_live(send, ledger, since, apply, skip, report):
    cache = {}
    # A network we can't read back keeps its history caption, so don't edit the same post twice.
    edited = {a.get('post') for a in ledger['actions'] if a.get('action') == 'edited'}
    for item in history(send, since):
        when = parse_time(item.get('upload_timestamp'))
        platform = item.get('platform')
        post_id = str(item.get('platform_post_id') or '')
        if (item.get('profile_username') != USER or not item.get('success') or not post_id
                or not when or when < since or post_id in skip or item.get('job_id') in skip):
            continue
        caption = item.get('post_caption') or ''
        # A photo post's LinkedIn and Facebook body is the title it was sent with, and history
        # files the short description as post_caption (found Dec 8th, 2026: two full LinkedIn
        # posts read as one line in history). Judge the longer of the two.
        title = item.get('post_title') or ''
        if platform in ('linkedin', 'facebook') and len(title) > len(caption):
            caption = title
        if platform == 'linkedin' and item.get('job_id') in ledger['pending_comments']:
            lines = ledger['pending_comments'][item['job_id']]
            def act_pending(action, note=''):
                report.append({'post': post_id, 'platform': platform, 'action': action, 'note': note})
            if not apply or comment_once(send, post_id, lines, act_pending):
                if apply:
                    ledger['pending_comments'].pop(item['job_id'], None)
        if is_story(platform, item.get('media_type'), caption):
            continue
        live_id, live_text = live_lookup(send, cache, platform, post_id, caption)
        if live_id is not None:
            caption = live_text
        elif platform in ('x', 'telegram') and post_id in edited:
            continue
        kind = KINDS.get(str(item.get('media_type', '')).lower(), 'photos')
        result = check(platform, caption, kind)
        if result.text == caption and not result.blocks:
            continue
        entry = {'at': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'platform': platform,
                 'post': post_id, 'posted': item.get('upload_timestamp'), 'fixes': result.fixes,
                 'blocks': result.blocks}

        def act(action, note=''):
            report.append(dict(entry, action=action, note=note))
            if apply:
                ledger['actions'].append(dict(entry, action=action, note=note))

        if result.text == caption:
            act('needs-writer', note='the gate cannot rewrite this; fix it at the writer')
            continue
        if platform not in EDIT_FIELD:
            act('not-editable', note=platform + ' posts cannot be edited after they publish')
            continue
        target = live_id or post_id
        if platform == 'facebook' and not live_id:
            # History gives a Reel or photo its media id. Editing that id answers success and
            # leaves the Page post's text as it was (found Dec 6th, 2026), so edit the Page post.
            target = facebook_post(send, caption, post_id)
            if not target:
                act('edit-failed', note='no Page post on Facebook carries this caption, so nothing was edited')
                continue
        body = {'platform': platform, 'user': USER, 'post_id': target, EDIT_FIELD[platform]: result.text}
        if platform == 'telegram':
            body['telegram_parse_mode'] = 'HTML'
            if kind != 'text':
                body['caption'] = body.pop('text')
        if not apply:
            act('would-edit', note=result.text)
            continue
        status, data = send('/uploadposts/posts/edit', 'POST', body)
        if status != 200 or data.get('success') is False:
            act('edit-failed', note='HTTP %d %s' % (status, json.dumps(data)[:300]))
            continue
        live = live_caption(send, platform, target)
        if live is not None and platform == 'linkedin':
            live = plain_linkedin(live)
        if live is not None and (check(platform, live, kind).fixes or check(platform, live, kind).blocks):
            act('edit-failed', note='the edit answered success but the live post still breaks a rule')
            continue
        act('edited', note=result.text)
        if platform == 'linkedin' and result.sources:
            comment_once(send, post_id, result.sources, act)


def audit_scheduled(send, ledger, apply, skip, report):
    status, data = send('/uploadposts/schedule')
    if status != 200:
        raise RuntimeError('schedule read failed, HTTP %d' % status)
    jobs = data.get('scheduled_posts') or data.get('jobs') or []
    for job in jobs:
        if job.get('profile_username') != USER or job.get('job_id') in skip:
            continue
        kind = KINDS.get(str(job.get('post_type', '')).lower(), 'photos')
        content = job.get('platform_content') or {}
        patch, moved, notes = {}, [], []
        for platform in job.get('platforms') or []:
            own = content.get(platform) or {}
            for field in ('title', 'caption'):
                text = own.get(field) if own else job.get(field)
                if not text or is_story(platform, kind, text):
                    continue
                result = check(platform, text, kind)
                if result.text != text:
                    patch.setdefault(platform, {})[field] = result.text
                    notes += ['%s %s: %s' % (platform, field, f) for f in result.fixes]
                    if platform == 'linkedin':
                        moved += [s for s in result.sources if s not in moved]
                if result.blocks:
                    report.append({'job': job['job_id'], 'platform': platform, 'action': 'needs-writer',
                                   'blocks': result.blocks, 'scheduled': job.get('scheduled_date')})
        if not patch:
            continue
        body = {'platform_content': patch}
        if len(job.get('platforms') or []) == 1:
            only = patch[job['platforms'][0]]
            if 'title' in only:
                body['title'] = only['title']
        entry = {'at': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'job': job['job_id'],
                 'scheduled': job.get('scheduled_date'), 'fixes': notes}
        if not apply:
            report.append(dict(entry, action='would-patch', note=json.dumps(patch, ensure_ascii=False)))
            continue
        status, data = send('/uploadposts/schedule/' + job['job_id'], 'PATCH', body)
        ok = status == 200 and data.get('success', True) is not False
        action = 'patched' if ok else 'patch-failed'
        report.append(dict(entry, action=action, note='' if ok else 'HTTP %d' % status))
        ledger['actions'].append(dict(entry, action=action))
        if ok and moved:
            ledger['pending_comments'][job['job_id']] = moved


def run(hours=30, apply=True, skip=(), send=transport, now=None):
    now = now or datetime.now(timezone.utc)
    ledger = load_ledger()
    report = []
    audit_live(send, ledger, now - timedelta(hours=hours), apply, set(skip), report)
    audit_scheduled(send, ledger, apply, set(skip), report)
    if apply:
        save_ledger(ledger)
    return report


def self_test():
    global LEDGER
    import tempfile
    tmp = Path(tempfile.mkdtemp())
    LEDGER = tmp / 'caption_audit.json'
    now = datetime(2026, 12, 6, 22, 0, tzinfo=timezone.utc)
    full = ('Nine incoming governors support pausing new data center development, and Alaska\'s '
            'governor-elect is one of them. Analysts estimate those pledges could affect as much as 45 '
            'percent of the planned US data center pipeline, and the 2027 session is where the terms get set. '
            'Governor-elect Jonathan Kreiss-Tomkins takes office December 7, and the Legislature meets in January '
            'with data center rules on the agenda.')
    hist = {'history': [
        {'platform': 'linkedin', 'platform_post_id': 'urn:li:share:1', 'profile_username': USER,
         'success': True, 'media_type': 'photo', 'upload_timestamp': '2026-12-06T20:00:00Z',
         'post_caption': full + '\n\nSource. Alston & Bird, December 1, 2026'},
        {'platform': 'instagram', 'platform_post_id': '9', 'profile_username': USER, 'success': True,
         'media_type': 'video', 'upload_timestamp': '2026-12-06T20:00:00Z', 'post_caption': 'Dottie and the Rock'},
        {'platform': 'threads', 'platform_post_id': '8', 'profile_username': USER, 'success': True,
         'media_type': 'photo', 'upload_timestamp': '2026-12-06T20:00:00Z',
         'post_caption': full + '\n\nFollow for an AI story every day.'},
        {'platform': 'facebook', 'platform_post_id': '7', 'profile_username': 'default', 'success': True,
         'media_type': 'photo', 'upload_timestamp': '2026-12-06T20:00:00Z', 'post_caption': 'Texas; not ours'},
        {'platform': 'facebook', 'platform_post_id': '6', 'profile_username': USER, 'success': True,
         'media_type': 'photo', 'upload_timestamp': '2026-12-06T20:00:00Z', 'post_caption': full},
        {'platform': 'facebook', 'platform_post_id': '5', 'profile_username': USER, 'success': True,
         'media_type': 'video', 'upload_timestamp': '2026-12-06T20:00:00Z',
         'post_caption': full + '\n\nFollow for a new Alaska AI story every day.'},
    ]}
    # What the networks show. A Reel's Page post has its own id, not the media id in history.
    live_media = [
        {'platform': 'linkedin', 'id': 'urn:li:share:1', 'caption': hist['history'][0]['post_caption']},
        {'platform': 'facebook', 'id': '200_55', 'caption': hist['history'][5]['post_caption']},
    ]
    sched = {'scheduled_posts': [
        {'job_id': 'j1', 'profile_username': USER, 'post_type': 'photo', 'platforms': ['linkedin'],
         'title': full + '\n\nhttps://alaskaaihq.com', 'platform_content': {
             'linkedin': {'title': full + '\n\nhttps://alaskaaihq.com', 'caption': ''}}},
    ]}
    calls = []

    def send(path, method='GET', body=None):
        calls.append((method, path, body))
        if path.startswith('/uploadposts/history'):
            return 200, hist if 'page=1&' in path else {'history': []}
        if path == '/uploadposts/schedule':
            return 200, sched
        if path == '/uploadposts/posts/edit':
            for m in live_media:
                if m['id'] == body['post_id']:
                    m['caption'] = body.get('commentary') or body.get('message')
        if path.startswith('/uploadposts/media?'):
            return 200, {'media': [dict(m) for m in live_media if m['platform'] in path]}
        if path.startswith('/uploadposts/comments?'):
            return 200, {'comments': [{'text': 'Get a free email https://alaskaaihq.com/subscribe/?c=li'}]}
        return 200, {'success': True}

    report = run(apply=False, send=send, now=now)
    assert not [c for c in calls if c[0] != 'GET'], calls
    assert {r['action'] for r in report} == {'would-edit', 'not-editable', 'would-patch'}, report

    calls.clear()
    report = run(apply=True, send=send, now=now)
    writes = [c for c in calls if c[0] != 'GET']
    edit = [c for c in writes if c[1] == '/uploadposts/posts/edit' and c[2]['platform'] == 'linkedin'][0][2]
    assert edit['commentary'] == full and edit['post_id'] == 'urn:li:share:1', edit
    comment = [c for c in writes if c[1] == '/uploadposts/comments/create'][0][2]
    assert comment['message'] == 'Source. Alston & Bird, December 1, 2026', comment
    patch = [c for c in writes if c[0] == 'PATCH'][0]
    assert patch[1] == '/uploadposts/schedule/j1' and patch[2]['title'] == full, patch
    reel = [c for c in writes if c[1] == '/uploadposts/posts/edit' and c[2]['platform'] == 'facebook'][0][2]
    assert reel['post_id'] == '200_55' and reel['message'] == full, reel  # the Page post, not the Reel id
    assert {r['action'] for r in report} >= {'edited'} and 'edit-failed' not in {r['action'] for r in report}, report
    assert len(writes) == 4, writes  # the Texas post and the clean Facebook post are untouched
    ledger = json.loads(LEDGER.read_text())
    # The bare link moved off the scheduled post is not commented: the first comment has the site.
    assert ledger['pending_comments'] == {'j1': ['https://alaskaaihq.com']}, ledger

    hist['history'][0]['post_caption'] = full
    hist['history'].append({'platform': 'linkedin', 'platform_post_id': 'urn:li:share:2', 'job_id': 'j1',
                            'profile_username': USER, 'success': True, 'media_type': 'photo',
                            'upload_timestamp': '2026-12-06T21:00:00Z', 'post_caption': full})
    sched['scheduled_posts'] = []
    calls.clear()
    run(apply=True, send=send, now=now)
    assert not [c for c in calls if c[1] == '/uploadposts/comments/create'], calls
    assert json.loads(LEDGER.read_text())['pending_comments'] == {}

    # History keeps the first caption. A post already fixed live is not edited again (Dec 7th, 2026).
    hist['history'] = [
        {'platform': 'linkedin', 'platform_post_id': 'urn:li:share:3', 'profile_username': USER,
         'success': True, 'media_type': 'photo', 'upload_timestamp': '2026-12-06T21:30:00Z',
         'post_caption': full + '\n\nhttps://alaskaaihq.com'},
        {'platform': 'telegram', 'platform_post_id': '13', 'profile_username': USER, 'success': True,
         'media_type': 'text', 'upload_timestamp': '2026-12-06T21:30:00Z',
         'post_caption': full + '\n\nFollow for an AI story every day.'},
    ]
    live_media.append({'platform': 'linkedin', 'id': 'urn:li:share:3',
                       'caption': full + ' {hashtag|\\#|Alaska} \\(and more\\)'})
    ledger = json.loads(LEDGER.read_text())
    ledger['actions'].append({'post': '13', 'platform': 'telegram', 'action': 'edited'})
    LEDGER.write_text(json.dumps(ledger))
    calls.clear()
    report = run(apply=True, send=send, now=now)
    assert not [c for c in calls if c[0] != 'GET'], calls
    assert report == [], report
    assert plain_linkedin('A {hashtag|\\#|Alaska} \\(x\\)\\*2') == 'A #Alaska (x)*2'

    # History files a photo post's short description as post_caption. The body is the title.
    hist['history'] = [{'platform': 'linkedin', 'platform_post_id': 'urn:li:share:4', 'profile_username': USER,
                        'success': True, 'media_type': 'photo', 'upload_timestamp': '2026-12-07T23:13:00Z',
                        'post_caption': '$40 an hour for Kodiak records research.', 'post_title': full}]
    calls.clear()
    report = run(apply=True, send=send, now=now)
    assert not [c for c in calls if c[0] != 'GET'], calls
    assert report == [], report
    print('caption_audit self-test OK')


def main(argv):
    if argv[1:2] == ['--self-test']:
        self_test()
        return 0
    parser = argparse.ArgumentParser()
    parser.add_argument('command', choices=['run'])
    parser.add_argument('--hours', type=int, default=30)
    parser.add_argument('--dry-run', action='store_true')
    parser.add_argument('--skip', nargs='*', default=[])
    args = parser.parse_args(argv[1:])
    report = run(args.hours, apply=not args.dry_run, skip=args.skip)
    for line in report:
        print(json.dumps(line, ensure_ascii=False))
    fixed = sum(r['action'] in ('edited', 'patched', 'comment') for r in report)
    open_items = [r for r in report if r['action'] in ('needs-writer', 'not-editable', 'edit-failed',
                                                       'patch-failed', 'comment-failed')]
    print('caption audit: %d fixed, %d need the writer or cannot be edited' % (fixed, len(open_items)))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
