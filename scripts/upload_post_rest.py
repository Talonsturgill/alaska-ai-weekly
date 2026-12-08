#!/usr/bin/env python3
"""Narrow Upload-Post REST transport for the released daily edition.

Authentication is injected by Claude cloud Network secrets for api.upload-post.com.
No credential argument, environment lookup, Authorization header, redirect or retry.
The director still owns release gates, account verification, the edition lease,
provider-history reconciliation and verification of each actual published post.
Social ownership uses a separate durable Git intent, never the production lease.
Official contract: https://docs.upload-post.com/api/upload-video (2026-11-10).
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from datetime import datetime, timezone
from upload_post_state import GitState
import post_windows
import story_guard
import x_series
from urllib.parse import urlencode, urlsplit, urlunsplit, parse_qsl

BASE = 'https://api.upload-post.com/api'
# SEVEN DAY STORY RULE (owner, December 7th, 2026): every real Alaska post is checked against the last
# 7 days of Upload-Post history, the queue and the lane ledgers before its claim. A repeat raises and
# nothing is sent. Tests swap this hook; nothing else may.
STORY_GUARD = story_guard.publish_check
ROUTES = {
    'users': ('/uploadposts/users', set()),
    'facebook-pin': ('/uploadposts/users/facebook-page', {'profile_username'}),
    'linkedin-pin': ('/uploadposts/users/linkedin-page', {'profile_username'}),
    'facebook-pages': ('/uploadposts/facebook/pages', {'profile'}),
    'linkedin-pages': ('/uploadposts/linkedin/pages', {'profile'}),
    'tiktok-settings': ('/uploadposts/tiktok/settings', {'profile'}),
    'pinterest-boards': ('/uploadposts/pinterest/boards', {'profile'}),
    'history': ('/uploadposts/history', {'page', 'limit'}),
    'status': ('/uploadposts/status', {'request_id', 'job_id'}),
    'media': ('/uploadposts/media', {'user', 'platform', 'page_urn', 'limit', 'cursor'}),
}
BRANDS = {
    'Talonsturgill/alaska-ai-weekly': ('alaska_ai', '117084989', 'video'),
    'Talonsturgill/alaskaaicarousels': ('alaska_ai', '117084989', 'carousel'),
    'Talonsturgill/TexasAIDispatch': ('default', '78748279', 'video'),
    'Talonsturgill/TexasAIDocket': ('default', '78748279', 'carousel'),
}
# Explicit supported subset. Unknown fields fail closed, never silently ignored.
OPTIONS = {
    'video': {
        'description', 'first_comment', 'media_type', 'facebook_media_type',
        'facebook_page_id', 'video_state', 'target_linkedin_page_id', 'visibility',
        'youtube_title', 'youtube_description', 'privacyStatus',
        'linkedin_description', 'facebook_description', 'post_mode', 'privacy_level',
        'is_ai_generated', 'is_aigc', 'containsSyntheticMedia',
        'selfDeclaredMadeForKids', 'brand_content_toggle', 'brand_organic_toggle',
        'disable_comment', 'disable_duet', 'disable_stitch',
        'made_with_ai',
        'threads_topic_tag', 'threads_is_made_with_ai', 'threads_alt_text',
        'bluesky_alt_text', 'bluesky_tags',
        'pinterest_board_id', 'pinterest_description', 'pinterest_alt_text', 'pinterest_link',
        'pinterest_cover_image_key_frame_time',
        'telegram_disable_notification', 'discord_alt_text',
    },
    'photos': {
        'description', 'first_comment', 'media_type', 'facebook_media_type',
        'facebook_page_id', 'target_linkedin_page_id', 'visibility',
        'linkedin_description', 'post_mode', 'privacy_level', 'tiktok_description',
        'auto_add_music', 'is_ai_generated', 'brand_content_toggle',
        'brand_organic_toggle', 'disable_comment',
        'x_thread_image_layout', 'made_with_ai',
        'threads_topic_tag', 'threads_is_made_with_ai',
        'bluesky_alt_text', 'bluesky_gallery', 'bluesky_tags',
        'pinterest_board_id', 'pinterest_description', 'pinterest_alt_text', 'pinterest_link',
        'telegram_disable_notification', 'discord_alt_text',
    },
    'document': {'description', 'target_linkedin_page_id', 'visibility'},
    'text': {'made_with_ai'},  # X series text posts only (scripts/x_series.py)
}
# Only outbound public copy, never comment text, upload media or receipts.
PUBLIC_COPY_FIELDS = ('description', 'facebook_description', 'linkedin_description',
                      'tiktok_description', 'youtube_description', 'youtube_title')
SUBSCRIBE_URL = 'https://alaskaaihq.com/subscribe/?c=%s'
SUBSCRIBE_CTA = ('Get a free email when the public can still weigh in on Alaska AI decisions '
                 + SUBSCRIBE_URL)

# No follow line (owner, December 3rd, 2026). A closing line like "Follow for a new Alaska AI
# story every day." makes the publication read like an automation. Until December 6th this helper
# deleted such a line silently, which hid the writer that kept making it. Now the caption gate
# (caption_gate.follow_lines) refuses it at the dry run, so the copy is fixed where it is written.


PUBLIC_URL = re.compile(
    r'(?:\b[a-z][a-z0-9+.-]*://|\bwww\.|'
    r'(?<![\w@-])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+'
    r'(?:[a-z]{2,63}|xn--[a-z0-9-]+)(?![\w-]))', re.I)
ENDPOINTS = {'video': ('/upload', 'video'), 'photos': ('/upload_photos', 'photos[]'),
             'document': ('/upload_document', 'document'), 'text': ('/upload_text', None)}


def CLOCK():
    """Current UTC time. Tests replace it; nothing else should."""
    return datetime.now(timezone.utc)


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(',', ':'), ensure_ascii=False)


def digest(value):
    return hashlib.sha256(canonical(value).encode()).hexdigest()


def file_hash(path):
    h = hashlib.sha256()
    with open(path, 'rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()


def require(condition, message):
    if not condition:
        raise ValueError(message)


# X (Twitter), owner's request 2026-11-30. One post per call like every other platform.
# Free (non-Premium) X: 280 weighted characters, up to 4 images per post, video up to 140 s.
# Upload-Post strips URLs from X copy and first comments unless a paid add-on is on, so the
# X copy carries no link and no first comment is sent (a link-only comment would post empty).
X_MAX_WEIGHT = 280
X_MAX_VIDEO_SECONDS = 140
X_MAX_VIDEO_BYTES = 512 * 1024 * 1024
X_MAX_IMAGE_BYTES = 5 * 1024 * 1024
X_OPTIONS = {'x_thread_image_layout', 'made_with_ai'}
# The owner's standing rules for anything published under their name.
X_BANNED_CHARACTERS = {'—': 'em dash', '–': 'en dash', ';': 'semicolon', ':': 'colon'}
X_NOT_THIS_THAT = re.compile(
    r"\b(?:it|this|that)(?:['’]s| is)\s+not\b[^.!?\n]*?[,;]\s*(?:it|this|that)(?:['’]s| is)\b", re.I)
X_ANY_URL = re.compile(
    r'(?:[a-z][a-z0-9+.-]*://|\bwww\.|(?<![\w@-])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+'
    r'(?:[a-z]{2,63}|xn--[a-z0-9-]+)(?![\w-]))', re.I)


def x_weight(text):
    """X's weighted length: Latin and common punctuation count 1, everything else 2."""
    import unicodedata
    total = 0
    for char in unicodedata.normalize('NFC', text):
        code = ord(char)
        light = (code <= 4351 or 8192 <= code <= 8205 or 8208 <= code <= 8223
                 or 8242 <= code <= 8247)
        total += 1 if light else 2
    return total


def owner_copy_problems(text, label):
    """The owner's standing rules for anything published under their name."""
    problems = []
    if X_ANY_URL.search(text):
        problems.append(label + ' must carry no link or domain')
    for char, name in X_BANNED_CHARACTERS.items():
        if char in text:
            problems.append(label + ' contains a ' + name)
    if re.search(r'\bpattern', text, re.I):
        problems.append(label + ' uses the word pattern')
    if X_NOT_THIS_THAT.search(text):
        problems.append(label + ' uses the "it is not X, it is Y" construction')
    return problems


def x_copy_problems(text):
    problems = []
    if not isinstance(text, str) or not text.strip():
        return ['X post needs text']
    if x_weight(text) > X_MAX_WEIGHT:
        problems.append('X post is over 280 weighted characters')
    problems += owner_copy_problems(text, 'X post')
    if len(re.findall(r'(?<!\w)#\w+', text)) > 1:
        problems.append('X post carries more than one hashtag')
    return problems


def x_video_seconds(path):
    try:
        result = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                 '-of', 'default=noprint_wrappers=1:nokey=1', str(path)],
                                capture_output=True, text=True, timeout=60, check=False)
    except (OSError, subprocess.TimeoutExpired):
        raise ValueError('X video duration could not be probed') from None
    try:
        return float(result.stdout.strip())
    except ValueError:
        raise ValueError('X video duration could not be probed') from None


def x_contract(platform, placement, kind, media, title, options):
    """Validate an X post in place; refuse X-only options anywhere else."""
    if platform != 'x':
        require(not (options.keys() & X_OPTIONS), 'X options on another platform')
        return
    require(placement == 'feed', 'X has no Story placement')
    require(kind in {'photos', 'video', 'text'}, 'X takes photos, one video or text, not a document')
    problems = x_copy_problems(title)
    require(not problems, '; '.join(problems))
    # No reply is sent: a link-only reply is emptied by the provider, and a plain reply adds nothing.
    options.pop('first_comment', None)
    if kind == 'text':
        require(not media, 'an X text post carries no media')
        require('x_thread_image_layout' not in options, 'x_thread_image_layout is for photos')
    elif kind == 'photos':
        for item in media:
            require(Path(item['path']).suffix.lower() in {'.jpg', '.jpeg', '.png', '.webp'},
                    'X images must be JPEG, PNG or WebP')
            require(Path(item['path']).stat().st_size <= X_MAX_IMAGE_BYTES, 'X image over 5 MB')
        layout = options.get('x_thread_image_layout')
        if len(media) > 4:
            require(isinstance(layout, str), 'more than 4 X images needs x_thread_image_layout')
        if layout is not None:
            require(isinstance(layout, str) and re.fullmatch(r'[0-4](?:,[0-4])*', layout),
                    'x_thread_image_layout must be comma-separated counts of 0 to 4')
            counts = [int(n) for n in layout.split(',')]
            require(sum(counts) == len(media), 'x_thread_image_layout must add up to the image count')
            require(counts[0] >= 1, 'the first X post must carry an image')
    else:
        require('x_thread_image_layout' not in options, 'x_thread_image_layout is for photos')
        path = Path(media[0]['path'])
        require(path.stat().st_size <= X_MAX_VIDEO_BYTES, 'X video over 512 MB')
        require(x_video_seconds(path) <= X_MAX_VIDEO_SECONDS,
                'X video over 140 s, the free-account limit')


# Threads, Bluesky, Pinterest, Telegram and Discord (owner, December 1st, 2026). Each is one more
# feed destination, posted after every other platform and only when `connected` shows that
# platform bound to this profile and not needing reauthorization. Limits come from the
# Upload-Post docs read December 1st, 2026 (upload-photo, upload-video, photo-requirements,
# video-requirements, upload-text) and are rounded down where a doc is vague. The post text is
# the manifest `title`; a platform `*_title` override is refused, so the checked text is the
# text that posts.
MB = 1000 * 1000
NEW_PLATFORMS = ('threads', 'bluesky', 'pinterest', 'telegram', 'discord')
NEW_PLATFORM_NAMES = {'threads': 'Threads', 'bluesky': 'Bluesky', 'pinterest': 'Pinterest',
                      'telegram': 'Telegram', 'discord': 'Discord'}
BRAND_SITE = 'https://alaskaaihq.com/'
NEW_PLATFORM_LIMITS = {
    # text: post text limit in `measure` units (code points never undercount graphemes, and
    # Telegram counts UTF-16 units). images: per post. alt: per alt text, None for no alt text.
    'threads': {'text': 500, 'measure': 'chars', 'images': 20, 'image_bytes': 8 * MB,
                'image_types': {'.jpg', '.jpeg', '.png'}, 'video_seconds': (0, 300),
                'video_bytes': 1000 * MB, 'video_types': {'.mp4', '.mov'}, 'alt': 1000},
    'bluesky': {'text': 300, 'measure': 'chars', 'images': 10, 'image_bytes': 10 * MB,
                'image_types': {'.jpg', '.jpeg', '.png', '.webp'}, 'video_seconds': (1, 600),
                'video_bytes': 300 * MB, 'video_types': {'.mp4', '.mpeg', '.webm', '.mov'}, 'alt': 1000},
    'pinterest': {'text': 100, 'measure': 'chars', 'images': 5, 'image_bytes': 20 * MB,
                  'image_types': {'.jpg', '.jpeg', '.png', '.webp'}, 'video_seconds': (4, 900),
                  'video_bytes': 2000 * MB, 'video_types': {'.mp4', '.mov', '.m4v'}, 'alt': 500},
    'telegram': {'text': 1024, 'measure': 'utf16', 'images': 10, 'image_bytes': 10 * MB,
                 'image_types': {'.jpg', '.jpeg', '.png', '.webp'}, 'video_seconds': (0, None),
                 'video_bytes': 50 * MB, 'video_types': {'.mp4', '.mov'}, 'alt': None},
    # Discord's own cap is the server's upload limit, 10 MB on a server without boosts, and it
    # counts the whole message, so the image cap is also the total for all attachments.
    'discord': {'text': 2000, 'measure': 'chars', 'images': 10, 'image_bytes': 10 * MB,
                'image_types': {'.jpg', '.jpeg', '.png', '.webp'}, 'video_seconds': (0, None),
                'video_bytes': 10 * MB, 'video_types': {'.mp4', '.mov', '.webm'}, 'alt': 1024},
}
PINTEREST_DESCRIPTION_MAX = 500
PINTEREST_FILM = 'dispatch_master_pinterest.mp4'
PINTEREST_IMAGE_BOX = ((600, 900), (2000, 3000))
NEW_PLATFORM_OPTIONS = {
    'threads': {'photos': {'threads_topic_tag', 'threads_is_made_with_ai'},
                'video': {'threads_topic_tag', 'threads_is_made_with_ai', 'threads_alt_text'}},
    'bluesky': {'photos': {'bluesky_alt_text', 'bluesky_gallery', 'bluesky_tags'},
                'video': {'bluesky_alt_text', 'bluesky_tags'}},
    'pinterest': {'photos': {'pinterest_board_id', 'pinterest_description', 'pinterest_alt_text',
                             'pinterest_link'},
                  'video': {'pinterest_board_id', 'pinterest_description', 'pinterest_alt_text',
                            'pinterest_link', 'pinterest_cover_image_key_frame_time'}},
    'telegram': {'photos': {'telegram_disable_notification'},
                 'video': {'telegram_disable_notification'}},
    'discord': {'photos': {'discord_alt_text'}, 'video': {'discord_alt_text'}},
}
NEW_OPTIONS = set().union(*(names for kinds in NEW_PLATFORM_OPTIONS.values() for names in kinds.values()))
ALT_SEPARATORS = {'bluesky': '||', 'discord': '|'}  # one alt text per image, in order
NEW_BANNED_WORDS = re.compile(r'\b(?:gaps?|matters|patterns?)\b', re.I)
MONTHS = r'(?:January|February|March|April|May|June|July|August|September|October|November|December)'
BARE_DATE = re.compile(r'\b' + MONTHS + r'\.?\s+\d{1,2}(?!\d|st\b|nd\b|rd\b|th\b)')
DAY_FIRST_DATE = re.compile(r'\b\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?' + MONTHS + r'\b')


def copy_length(text, measure):
    import unicodedata
    if measure == 'utf16':
        return len(text.encode('utf-16-le')) // 2
    return len(unicodedata.normalize('NFC', text))


def new_copy_problems(text, label, edition_id, limit=None, measure='chars', hashtags=1):
    """The owner's rules for anything published under their name, plus the brand's own."""
    if not isinstance(text, str) or not text.strip():
        return [label + ' needs text']
    problems = []
    if limit is not None and copy_length(text, measure) > limit:
        problems.append('%s is over %d characters' % (label, limit))
    problems += owner_copy_problems(text, label)
    if NEW_BANNED_WORDS.search(text):
        problems.append(label + ' uses a banned word (gap, matters, pattern)')
    if re.search(r'\bcannot\b', text, re.I):
        problems.append(label + " writes cannot, write can't")
    if re.search(r'@\[|\]\(urn:', text):
        problems.append('organization tags belong only in LinkedIn text, not ' + label)
    if BARE_DATE.search(text) or DAY_FIRST_DATE.search(text):
        problems.append(label + ' writes a date without the ordinal, month first ("August 10th")')
    year = edition_id[:4] if isinstance(edition_id, str) and re.match(r'\d{4}-', edition_id) else None
    if year and re.search(r'\b' + MONTHS + r'\s+\d{1,2}(?:st|nd|rd|th),?\s+' + year + r'\b', text):
        problems.append(label + ' writes the current year after a date')
    if hashtags is not None and len(re.findall(r'(?<!\w)#\w+', text)) > hashtags:
        problems.append('%s carries more than %d hashtag' % (label, hashtags))
    return problems


def probe_values(path, entries, label):
    """ffprobe, failing closed: a missing, hung or unreadable probe refuses the post."""
    try:
        result = subprocess.run(['ffprobe', '-v', 'error', *entries,
                                 '-of', 'default=noprint_wrappers=1:nokey=1', str(path)],
                                capture_output=True, text=True, timeout=60, check=False)
    except (OSError, subprocess.TimeoutExpired):
        raise ValueError(label + ' could not be probed') from None
    if result.returncode:
        raise ValueError(label + ' could not be probed')
    return result.stdout.split()


def media_seconds(path, name):
    values = probe_values(path, ['-show_entries', 'format=duration'], name + ' video duration')
    try:
        seconds = float(values[0])
    except (IndexError, ValueError):
        raise ValueError(name + ' video duration could not be probed') from None
    require(seconds == seconds and 0 < seconds < float('inf'), name + ' video duration could not be probed')
    return seconds


def image_size(path, name):
    values = probe_values(path, ['-select_streams', 'v:0', '-show_entries', 'stream=width,height'],
                          name + ' image size')
    try:
        width, height = int(values[0]), int(values[1])
    except (IndexError, ValueError):
        raise ValueError(name + ' image size could not be probed') from None
    return width, height


# Threads, tuned for Threads (owner, December 1st, 2026). Sources read December 1st, 2026:
# Meta's Threads API docs (one topic tag per post, sent as its own field; an in-text hashtag is
# the "not preferred" way and only the first one counts), Meta's March 2025 note that posts with
# a topic "generally receive more views", and Buffer's 2025 Threads data (link posts have the
# lowest median engagement). So every post carries the brand topic tag through the API, no
# hashtag in the text and no link in the post, and the signup link goes in a reply under it.
# Each brand keeps its own topic and its own signup link: Alaska AI's reply is the alerts signup,
# and Texas sends a reply only when its routine writes one, pointing at its own site.
THREADS_TOPIC_TAGS = {'alaska_ai': 'Alaska', 'default': 'Texas'}
THREADS_REPLIES = {'alaska_ai': SUBSCRIBE_CTA % 'th'}
THREADS_REPLY_SITES = {'alaska_ai': 'alaskaaihq.com', 'default': 'texasaidocket.com'}


def threads_native(options, reply, check, user):
    require(user in THREADS_TOPIC_TAGS, 'Threads needs a bound brand profile')
    brand_tag = THREADS_TOPIC_TAGS[user]
    tag = options.setdefault('threads_topic_tag', brand_tag)
    require(tag == brand_tag, 'the Threads topic tag for this brand is always ' + brand_tag)
    reply = THREADS_REPLIES.get(user) if reply is None else reply
    if reply is None:
        return
    require(isinstance(reply, str), 'the Threads reply must be text')
    links = [word for word in reply.split() if PUBLIC_URL.search(word)]
    site = THREADS_REPLY_SITES[user]
    require(len(links) == 1 and re.match(r'https://(?:www\.)?' + re.escape(site) + r'(?:/|$)', links[0]),
            'the Threads reply carries exactly one link, to https://' + site + '/')
    check(' '.join(word for word in reply.split() if word not in links), 'Threads reply', 400, hashtags=0)
    options['first_comment'] = reply


# Bluesky, Pinterest and Telegram, each in its own shape (owner, December 2nd, 2026). Sources read
# December 2nd, 2026:
# - Bluesky does not depromote links (COO Rose Wang, quoted by eMarketer) and sends publishers
#   real referral traffic, but a Bluesky post holds one embed. The slides or the film stay in the
#   post and the site link rides in a reply, where Upload-Post resolves it into a link card. Hidden
#   tags feed custom feeds and search, and the language tag puts the post in English feeds.
# - Telegram pushes every channel post to every subscriber. A bold first line is the channel
#   headline (HTML parse mode). The film carries one URL button under the video. An album cannot
#   carry a button (Bot API sendMediaGroup), so the deck's link goes in a reply under the album.
# - Pinterest is search. Pinterest's own guide asks for a link to the page that matches the pin,
#   so the deck pin opens that edition's archive page and the film pin opens its own watch page.
SOCIAL_REPLY_TAGS = {'bluesky': 'bs', 'telegram': 'tg'}
SITE_LINK = re.compile(r'https://(?:www\.)?alaskaaihq\.com(?:/|$)')
TELEGRAM_BUTTON = 'Get free deadline alerts'
ARCHIVE_ROOT = Path(__file__).resolve().parent.parent / 'docs' / 'archive'


def site_reply(reply, label, check, limit=None, measure='chars'):
    """A reply that carries exactly one alaskaaihq.com link and otherwise keeps the copy rules."""
    require(isinstance(reply, str) and reply.strip(), label + ' must be text')
    words = reply.split()
    links = [word for word in words if PUBLIC_URL.search(word)]
    require(len(links) == 1 and bool(SITE_LINK.match(links[0])),
            label + ' carries exactly one link, to https://alaskaaihq.com/')
    require(limit is None or copy_length(reply, measure) <= limit, '%s is over %d characters' % (label, limit or 0))
    check(' '.join(word for word in words if word not in links), label, hashtags=0)
    return reply


def bluesky_native(options, reply, check):
    reply = SUBSCRIBE_CTA % SOCIAL_REPLY_TAGS['bluesky'] if reply is None else reply
    options['first_comment'] = site_reply(reply, 'Bluesky reply', check, 300)
    options['bluesky_langs'] = 'en'


def telegram_native(options, title, kind, reply, check):
    require(not re.search(r'[<>&]', title), 'Telegram text has no <, > or &, write "and"')
    head, _, rest = title.partition('\n')
    options['telegram_title'] = '<b>' + head.strip() + '</b>' + ('\n' + rest if rest else '')
    options['telegram_parse_mode'] = 'HTML'
    if kind == 'video':
        require(reply is None, 'the Telegram film carries the signup button, send no first_comment')
        options['telegram_reply_markup'] = json.dumps(
            {'inline_keyboard': [[{'text': TELEGRAM_BUTTON, 'url': SUBSCRIBE_URL % SOCIAL_REPLY_TAGS['telegram']}]]},
            separators=(',', ':'))
    else:
        reply = SUBSCRIBE_CTA % SOCIAL_REPLY_TAGS['telegram'] if reply is None else reply
        options['first_comment'] = site_reply(reply, 'Telegram reply', check, 1024, 'utf16')
        options['telegram_first_comment_as_reply'] = True


def pinterest_destination(kind, edition_id):
    """The page that matches the pin (owner, December 6th, 2026: every pin links to its own page)."""
    return pinterest_route(kind, edition_id)['link']


# Every film pin links to the film's own page (owner, December 6th, 2026). scripts/publish_feed.py
# adds the film to the site feed and, in the same push, writes its watch page with the site's own
# generator (alaskaaicarousels scripts/pinterest_route.py film <id>), then records what it pushed
# in FEED_RECORD. The pin links to https://alaskaaihq.com/watch/<id>/ when that record is today's
# film and says the page went out, else to the film's topic page, else the films page. Never the
# home page while a better page exists.
FEED_RECORD = Path(__file__).resolve().parent.parent / 'out' / 'dispatch' / 'feed_entry.json'
TOPIC_SLUGS = {'data-centers', 'power-and-the-grid', 'land-and-permitting', 'defense-and-federal',
               'research-and-science', 'data-sovereignty', 'state-policy'}
# Subject boards by exact name (created by the owner December 6th, 2026). The brand board takes
# anything unclear. Never a hard-coded board ID: the helper reads the live board list.
PINTEREST_BOARDS = {
    'data-centers': 'Alaska Data Centers',
    'power': 'Alaska Power and Energy',
    'science': 'Alaska Science and Ocean Tech',
    'policy': 'AI Policy in Alaska',
    'government': 'AI in Alaska Government',
}


def film_record(edition_id):
    """Today's feed record from scripts/publish_feed.py, or None."""
    try:
        record = json.loads(FEED_RECORD.read_text())
    except (OSError, ValueError):
        return None
    edition = edition_id if isinstance(edition_id, str) else ''
    if not (isinstance(record, dict) and record.get('pushed') is True
            and re.fullmatch(r'[A-Za-z0-9._-]+', str(record.get('id') or ''))
            and not str(record['id']).startswith('.')
            and re.fullmatch(r'\d{4}-\d{2}-\d{2}', edition[:10]) and record.get('date') == edition[:10]):
        return None
    return record


def pinterest_route(kind, edition_id):
    """{'link', 'subject'} for an Alaska pin."""
    if kind == 'video':
        record = film_record(edition_id) or {}
        subject = record.get('subject') if record.get('subject') in PINTEREST_BOARDS else None
        if record and record.get('watch_page') == 'watch/%s/' % record['id']:
            return {'link': BRAND_SITE + 'watch/%s/' % record['id'], 'subject': subject}
        if record.get('topic') in TOPIC_SLUGS:
            return {'link': BRAND_SITE + 'topics/%s/' % record['topic'], 'subject': subject}
        return {'link': BRAND_SITE + 'videos/', 'subject': subject}
    edition = edition_id if isinstance(edition_id, str) else ''
    if '-agency-' in edition:
        return {'link': BRAND_SITE + 'agency-ai/', 'subject': 'government'}
    if re.fullmatch(r'\d{4}-\d{2}-\d{2}', edition) and (ARCHIVE_ROOT / edition / 'index.html').is_file():
        return {'link': BRAND_SITE + 'archive/' + edition + '/', 'subject': None}
    return {'link': BRAND_SITE, 'subject': None}


def board_key(name):
    return re.sub(r'[^a-z0-9]', '', name.lower()) if isinstance(name, str) else ''


def pick_subject_board(response, subject, brand):
    """(board_id, board_name) for the subject from the live list, else the brand board. A subject
    board counts only when exactly one live board carries its name."""
    boards = response.get('boards') if isinstance(response, dict) else None
    name = PINTEREST_BOARDS.get(subject)
    if name and isinstance(boards, list):
        hits = [b for b in boards if isinstance(b, dict) and board_key(b.get('name')) == board_key(name)
                and re.fullmatch(r'[0-9]{1,32}', str(b.get('id', '')))]
        if len(hits) == 1:
            return str(hits[0]['id']), hits[0]['name']
    return brand


# Pinterest-native pins (owner, December 6th, 2026). Pin titles open with the words people search,
# which on this account always name Alaska. Descriptions are two or three plain sentences with no
# hashtag. An Alaska image pin is 2:3, 1000 x 1500, its cover designed by alaskaaicarousels
# scripts/pinterest_pins.py compose, which writes PIN_DESIGN_MARK into the file.
PIN_SIZE = (1000, 1500)
PIN_DESIGN_MARK = b'alaskaai-pin-design/1'
PIN_TITLE_MIN = 20
ALASKA_WORD = re.compile(r"^alaska(?:'s|n|ns)?$", re.I)


def designed_pin(path):
    with Path(path).open('rb') as stream:
        return PIN_DESIGN_MARK in stream.read(256 * 1024)


def pinterest_title_problems(title):
    words = re.findall(r"[A-Za-z0-9'$,.%]+", title or '')
    problems = []
    if len((title or '').strip()) < PIN_TITLE_MIN:
        problems.append('the Pinterest title is under %d characters, say what the pin is' % PIN_TITLE_MIN)
    if not any(ALASKA_WORD.match(word.strip(".,'")) for word in words[:3]):
        problems.append('the Pinterest title opens with the words people search, Alaska in the first '
                        'three words ("Alaska earthquake AI ...")')
    if re.search(r'[?!]|\.\.\.|\u2026', title or ''):
        problems.append('the Pinterest title is a plain search line, no question, exclamation or ellipsis')
    return problems


def pinterest_description_problems(text):
    problems = []
    sentences = re.findall(r'[.!?](?=\s+["A-Z0-9$]|\s*$)', (text or '').strip())
    if not 2 <= len(sentences) <= 3:
        problems.append('the Pinterest description is two or three sentences, it has %d' % len(sentences))
    alaska = len(re.findall(r"\bAlaska(?:'s|n|ns)?\b", text or '', re.I))
    if not 1 <= alaska <= 2:
        problems.append('the Pinterest description names Alaska once, naturally (it does %d times)' % alaska)
    return problems


def new_platform_contract(platform, placement, kind, media, title, options, edition_id, user=None, boards=None):
    """Validate a Threads, Bluesky, Pinterest, Telegram or Discord post in place; refuse their
    options anywhere else."""
    if platform not in NEW_PLATFORMS:
        require(not (options.keys() & NEW_OPTIONS),
                'Threads, Bluesky, Pinterest, Telegram or Discord options on another platform')
        return
    name, limits = NEW_PLATFORM_NAMES[platform], NEW_PLATFORM_LIMITS[platform]
    require(placement == 'feed', name + ' has no Story placement')
    require(kind in {'photos', 'video'}, name + ' takes photos or one video, not a document')
    # Threads, Bluesky and Telegram keep a link-free post and carry one site link in a reply (or,
    # for the Telegram film, a button). Pinterest carries it in the pin link. Discord stands alone.
    reply = options.pop('first_comment', None)
    extra = options.keys() - NEW_PLATFORM_OPTIONS[platform][kind]
    require(not extra, 'unsupported %s option: %s' % (name, ', '.join(sorted(extra))))

    def check(text, label, limit=None, measure='chars', hashtags=1):
        problems = new_copy_problems(text, label, edition_id, limit, measure, hashtags)
        require(not problems, '; '.join(problems))

    alaska_pin = platform == 'pinterest' and user == 'alaska_ai'
    check(title, 'Pinterest title' if platform == 'pinterest' else name + ' post',
          limits['text'], limits['measure'], hashtags=0 if platform == 'threads' or alaska_pin else 1)
    if platform == 'threads':
        threads_native(options, reply, check, user)
    elif platform == 'bluesky' and user == 'alaska_ai':
        bluesky_native(options, reply, check)
    elif platform == 'telegram' and user == 'alaska_ai':
        telegram_native(options, title, kind, reply, check)
    for key in ('threads_is_made_with_ai', 'bluesky_gallery', 'telegram_disable_notification'):
        require(key not in options or type(options[key]) is bool, key + ' must be true or false')
    if platform == 'pinterest':
        board = options.get('pinterest_board_id')
        require(isinstance(board, str) and bool(re.fullmatch(r'[0-9]{1,32}', board)),
                'Pinterest needs the brand board ID from the connected check')
        if 'pinterest_description' in options:
            check(options['pinterest_description'], 'Pinterest description', PINTEREST_DESCRIPTION_MAX,
                  hashtags=0 if alaska_pin else 1)
        found = pinterest_route(kind, edition_id) if alaska_pin else {'link': BRAND_SITE, 'subject': None}
        destination = found['link']
        require(urlsplit(destination).scheme == 'https' and urlsplit(destination).hostname == 'alaskaaihq.com',
                'the Pinterest link must be a page on alaskaaihq.com')
        require(options.get('pinterest_link', destination) in {BRAND_SITE, destination},
                'the Pinterest link must be ' + destination)
        options['pinterest_link'] = destination
        if alaska_pin:
            # One board per pin, by subject, by name from the live board list (owner, December 6th,
            # 2026), the brand board for anything unclear.
            brand = pick_pinterest_board(boards) if boards is not None else (None, 'not read')
            require(brand[0] is not None, 'Alaska Pinterest needs the live board list (%s)' % brand[1])
            board_id, board_name = pick_subject_board(boards, found.get('subject'), brand)
            require(board in {brand[0], board_id},
                    'this pin belongs on the board %s (%s), not %s' % (board_name, board_id, board))
            options['pinterest_board_id'] = board_id
            require('pinterest_description' in options, 'an Alaska pin carries pinterest_description')
            problems = pinterest_title_problems(title) + pinterest_description_problems(options['pinterest_description'])
            require(not problems, '; '.join(problems))
        frame = options.get('pinterest_cover_image_key_frame_time')
        require(frame is None or (type(frame) is int and 0 <= frame <= 900),
                'pinterest_cover_image_key_frame_time must be whole seconds into the video')
        # Pinterest matched the CC BY Kevin MacLeod bed in a pin's video and muted it (owner,
        # December 3rd, 2026). Every other platform keeps that track and its credit. Pinterest
        # takes Alaska video only as the film's music-free cut, which scripts/pinterest_cut.py
        # makes, and the deck lanes send Pinterest images only.
        if kind == 'video' and user == 'alaska_ai':
            require([Path(item['path']).name for item in media] == [PINTEREST_FILM],
                    'Alaska Pinterest video must be the music-free cut ' + PINTEREST_FILM
                    + ' (scripts/pinterest_cut.py), never a video with the music bed')
    if 'threads_topic_tag' in options:
        tag = options['threads_topic_tag']
        require(isinstance(tag, str) and 1 <= len(tag) <= 50 and not re.search(r'[.&]', tag),
                'threads_topic_tag must be 1 to 50 characters with no period or ampersand')
        check(tag, 'Threads topic tag', hashtags=None)
    if 'bluesky_tags' in options:
        tags = options['bluesky_tags']
        parts = [part.strip() for part in tags.split(',')] if isinstance(tags, str) else []
        require(0 < len(parts) <= 8 and all(re.fullmatch(r'#?\S{1,64}', part) for part in parts),
                'bluesky_tags must be 1 to 8 comma-separated tags of up to 64 characters, no spaces')
        check(tags, 'Bluesky tags', hashtags=None)
    alt_key = platform + '_alt_text'
    if alt_key in options:
        value = options[alt_key]
        require(isinstance(value, str), alt_key + ' must be text')
        separator = ALT_SEPARATORS.get(platform) if kind == 'photos' else None
        parts = value.split(separator) if separator else [value]
        require(len(parts) <= len(media), alt_key + ' has more entries than media')
        for part in parts:
            check(part, name + ' alt text', limits['alt'], hashtags=None)
    if kind == 'photos':
        require(len(media) <= limits['images'], '%s takes at most %d images per post' % (name, limits['images']))
        total, sizes = 0, set()
        for item in media:
            path = Path(item['path'])
            require(path.suffix.lower() in limits['image_types'],
                    '%s images must be %s' % (name, ', '.join(sorted(limits['image_types']))))
            size = path.stat().st_size
            total += size
            require(size <= limits['image_bytes'], '%s image over %d MB' % (name, limits['image_bytes'] // MB))
            if platform == 'pinterest':
                width, height = image_size(path, name)
                (low_w, low_h), (high_w, high_h) = PINTEREST_IMAGE_BOX
                require(low_w <= width <= high_w and low_h <= height <= high_h,
                        'Pinterest images must be 600x900 to 2000x3000 pixels')
                if alaska_pin:
                    require((width, height) == PIN_SIZE,
                            'Alaska pins are 2:3, 1000 x 1500, not %dx%d' % (width, height))
                sizes.add((width, height))
        if alaska_pin:
            require(designed_pin(media[0]['path']),
                    'the first Alaska pin is the designed cover (pinterest_pins.py compose), '
                    'never a reused square or a slide on a blur')
        require(len(sizes) <= 1, 'a Pinterest carousel needs images of one size')
        if platform == 'discord':
            require(total <= limits['image_bytes'], 'Discord attachments over 10 MB in total')
        if platform == 'bluesky' and len(media) > 4:
            require(options.get('bluesky_gallery', True) is True, 'more than 4 Bluesky images needs bluesky_gallery')
            options['bluesky_gallery'] = True
    else:
        path = Path(media[0]['path'])
        require(path.suffix.lower() in limits['video_types'],
                '%s video must be %s' % (name, ', '.join(sorted(limits['video_types']))))
        require(path.stat().st_size <= limits['video_bytes'],
                '%s video over %d MB' % (name, limits['video_bytes'] // MB))
        low, high = limits['video_seconds']
        seconds = media_seconds(path, name)
        require(seconds >= low, '%s video under %d s' % (name, low))
        require(high is None or seconds <= high, '%s video over %s s' % (name, high))


def pick_pinterest_board(response):
    """The one board named like the brand, or None and the reason."""
    boards = response.get('boards') if isinstance(response, dict) else None
    if not isinstance(boards, list):
        return None, 'Pinterest boards could not be read'

    def key(board):
        name = board.get('name')
        return re.sub(r'[^a-z0-9]', '', name.lower()) if isinstance(name, str) else ''
    valid = [board for board in boards if isinstance(board, dict)
             and re.fullmatch(r'[0-9]{1,32}', str(board.get('id', '')))]
    exact = [board for board in valid if key(board) in {'alaskaai', 'alaskaaihq'}]
    close = [board for board in valid if key(board).startswith('alaskaai')]
    for group in (exact, close):
        if len(group) == 1:
            return str(group[0]['id']), group[0]['name']
        if len(group) > 1:
            return None, 'more than one Pinterest board is named like the brand'
    return None, 'no Pinterest board named like the brand (Alaska AI)'


def account_status(users, user):
    """Which new platforms have an account bound to this profile. Anything unclear is not connected."""
    profiles = users.get('profiles') if isinstance(users, dict) else None
    matches = [p for p in profiles if isinstance(p, dict) and p.get('username') == user] if isinstance(profiles, list) else []
    result = {}
    for platform in NEW_PLATFORMS:
        name = NEW_PLATFORM_NAMES[platform]
        if len(matches) != 1:
            result[platform] = {'state': 'NOT_CONNECTED', 'reason': 'profile %s not found once in users' % user}
            continue
        profile = matches[0]
        accounts = profile.get('social_accounts')
        account = accounts.get(platform) if isinstance(accounts, dict) else None
        if not (isinstance(account, dict) and account) and not (isinstance(account, str) and account.strip()):
            result[platform] = {'state': 'NOT_CONNECTED', 'reason': 'no %s account on profile %s' % (name, user)}
        elif profile.get('reauth_required') is True or (isinstance(account, dict) and account.get('reauth_required') is True):
            result[platform] = {'state': 'NOT_CONNECTED', 'reason': '%s needs reauthorization' % name}
        else:
            result[platform] = {'state': 'CONNECTED'}
    return result


def new_platform_status(users, user, boards=None):
    """Which new platforms the bound profile can post to now; Pinterest also needs a brand board."""
    result = account_status(users, user)
    if result['pinterest']['state'] == 'CONNECTED':
        board_id, detail = pick_pinterest_board(boards)
        if board_id:
            subjects = {name: pick_subject_board(boards, key, (None, None))[0]
                        for key, name in PINTEREST_BOARDS.items()}
            result['pinterest'] = {'state': 'CONNECTED', 'board_id': board_id, 'board_name': detail,
                                   'subject_boards': {k: v for k, v in subjects.items() if v}}
        else:
            result['pinterest'] = {'state': 'NO_BOARD', 'reason': detail}
    return result


def linkedin_mentions(platform, title, options):
    """Organization tags (owner, November 30th, 2026) only in LinkedIn text, only from the
    verified registry with the Page's exact name. Any other platform gets plain text."""
    import linkedin_mentions as mentions
    linkedin_text = {'linkedin_description'} | ({'title', 'description'} if platform == 'linkedin' else set())
    for field, value in [('title', title), *((k, options[k]) for k in PUBLIC_COPY_FIELDS if k in options)]:
        if field in linkedin_text:
            issues = mentions.problems(value)
            require(not issues, 'LinkedIn organization tag refused in %s: %s' % (field, '; '.join(issues)))
        else:
            require(not re.search(r'@\[|\]\(urn:', value), 'organization tags belong only in LinkedIn text: ' + field)


# The caption gate (owner, December 6th, 2026): "If I have rules and I give them to you ... why
# would you not put them in the code?" Every Alaska upload passes scripts/caption_gate.py here,
# right after the LinkedIn tag check and before anything reaches Upload-Post. It rewrites what it can
# (a source line or bare link moves to the LinkedIn first comment, dashes, semicolons and colons,
# the LinkedIn opening joined into one paragraph past the fold) and refuses what only a writer
# can fix (a thin or headline-only post, a link inside a sentence, a disclosure). Every rewrite
# is printed and kept in CAPTION_GATE_LOG so the run report and the receipt carry it.
CAPTION_GATE_LOG = []


def gate_captions(manifest, options, platform, kind, placement, repo):
    import caption_gate
    comment_key = None
    if platform == 'linkedin':
        comment_key = 'linkedin_first_comment' if 'linkedin_first_comment' in options else 'first_comment'
        if repo == 'Talonsturgill/alaska-ai-weekly' and kind == 'video':
            # The film's LinkedIn first comment is the subscribe ask; a moved source follows it.
            options = dict(options)
            options.setdefault('first_comment', SUBSCRIBE_CTA % 'li')
    elif platform == 'facebook' and placement == 'feed':
        # A Facebook feed post's sources move to its first comment, after the subscribe ask.
        comment_key = 'first_comment'
        options = dict(options)
        options.setdefault('first_comment', SUBSCRIBE_CTA % 'fb')
    copy = {'title': manifest['title'],
            **{k: v for k, v in options.items() if k in caption_gate.BODY_FIELDS}}
    if comment_key and comment_key in options:
        copy[comment_key] = options[comment_key]
    gated, fixes, blocks = caption_gate.review_fields(platform, kind, placement, copy, comment_key)
    require(not blocks, 'caption gate refused ' + platform + ': ' + '; '.join(blocks))
    for line in fixes:
        CAPTION_GATE_LOG.append('%s %s: %s' % (manifest.get('edition_id'), platform, line))
        print('caption gate fixed %s %s: %s' % (manifest.get('edition_id'), platform, line), file=sys.stderr)
    options = dict(options)
    for key, value in gated.items():
        if key != 'title' and (key in options or key == comment_key):
            options[key] = value
    return dict(manifest, title=gated['title']), options


def build(manifest, boards=None):
    """Validate a single bound destination and return path, fields, media, identity."""
    require(isinstance(manifest, dict), 'manifest must be an object')
    required = {'repository', 'edition_id', 'user', 'platform', 'placement',
                'segment_index', 'media_type', 'media', 'title'}
    require(required <= manifest.keys() <= required | {'options', 'slot'}, 'invalid manifest fields')
    repo = manifest['repository']
    require(repo in BRANDS, 'repository is not an authorized daily routine')
    user, organization, routine = BRANDS[repo]
    # An agency-find story posts from the deck repo in its own window (owner, December 2nd, 2026).
    slot = manifest.get('slot', routine)
    require(slot == routine or (routine == 'carousel' and slot in {'news', 'news_2'}),
            'slot must be news or news_2, and only for the deck repository')
    require(manifest['user'] == user, 'profile does not match repository')
    require(isinstance(manifest['edition_id'], str) and manifest['edition_id'].strip(), 'edition ID required')
    platform, placement, kind = (manifest[k] for k in ('platform', 'placement', 'media_type'))
    require(platform in {'facebook', 'linkedin', 'instagram', 'tiktok', 'youtube', 'x', *NEW_PLATFORMS}, 'unsupported platform')
    require(placement in {'feed', 'story'}, 'unsupported placement')
    require(type(manifest['segment_index']) is int and manifest['segment_index'] >= 0, 'invalid segment index')
    # X series (owner, December 2nd, 2026): on Alaska X, feed segments 1 and up are the extra
    # standalone posts of one story, each in its own slot. See scripts/x_series.py.
    series = placement == 'feed' and manifest['segment_index'] > 0
    require(not series or (platform == 'x' and user == 'alaska_ai' and slot == routine
                           and manifest['segment_index'] in x_series.SERIES[routine]),
            'feed segment index must be zero, except an Alaska X series post in its x_series.py slot')
    require(kind in ENDPOINTS, 'unsupported media type')
    if series:
        require(kind in x_series.series_kinds(routine, manifest['segment_index']),
                'X series segment %d takes %s' % (manifest['segment_index'],
                                                  ' or '.join(x_series.series_kinds(routine, manifest['segment_index']))))
    else:
        require(kind != 'text', 'text posts are only for the Alaska X series')
        require(kind == 'video' if routine == 'video' else kind in {'document', 'photos'}, 'media does not match routine')
    require(kind != 'document' or (platform == 'linkedin' and placement == 'feed'), 'documents require LinkedIn feed')
    require(kind != 'photos' or platform != 'youtube', 'YouTube cannot publish a photo carousel')
    require(routine != 'carousel' or platform != 'linkedin' or kind == 'document', 'LinkedIn carousel requires released PDF')
    require(placement != 'story' or platform in {'facebook', 'instagram'}, 'unsupported Story destination')
    media = manifest['media']
    require(isinstance(media, list) and (media or kind == 'text'), 'ordered media list required')
    require(kind == 'text' or (kind == 'photos' and placement == 'feed') or len(media) == 1, 'one media item required')
    if series and kind == 'photos':
        require(len(media) == 1, 'an X series image post carries exactly one image')
    if platform == 'x' and user == 'alaska_ai':
        # Every Alaska X post is one post, never a thread: X ranks a thread by its first post
        # and the cap counts every tweet of it. Up to 4 images, the most one X post holds.
        require(len(media) <= 4, 'an Alaska X post carries at most 4 images, never a thread')
        require('x_thread_image_layout' not in manifest.get('options', {}),
                'Alaska X posts are single posts; x_thread_image_layout is refused')
    for item in media:
        require(isinstance(item, dict) and set(item) == {'path', 'sha256'}, 'media needs local path and sha256; remote URLs are not accepted')
        require(isinstance(item['sha256'], str) and re.fullmatch('[a-f0-9]{64}', item['sha256']), 'invalid media SHA256')
        path = Path(item['path'])
        require(path.is_file(), 'media file missing')
        require(file_hash(path) == item['sha256'], 'local media hash mismatch')
    require(isinstance(manifest['title'], str) and manifest['title'].strip(), 'title/caption required')
    options = dict(manifest.get('options', {}))
    require(options.keys() <= OPTIONS[kind], 'unsupported REST option')
    require(all(isinstance(v, (str, bool, int)) for v in options.values()), 'options must be scalar values')

    if user == 'alaska_ai':
        linkedin_mentions(platform, manifest['title'], options)
        manifest, options = gate_captions(manifest, options, platform, kind, placement, repo)
        for field, value in [('title', manifest['title']),
                             *((k, options[k]) for k in PUBLIC_COPY_FIELDS if k in options)]:
            require(isinstance(value, str) and not PUBLIC_URL.search(value),
                    'Alaska social post body must be link-free: ' + field)
        if placement == 'story' or platform == 'tiktok':
            # Other placements are intentionally optional; no comment-capability
            # proof is carried in this manifest, so publish without a link.
            options.pop('first_comment', None)
            options.pop('linkedin_first_comment', None)
        elif platform in {'facebook', 'instagram', 'youtube'}:
            # The default link comment asks for the email (owner, December 1st, 2026).
            # The ?c= tag lets the site's own counter attribute the visit.
            options.setdefault('first_comment', SUBSCRIBE_CTA % {
                'facebook': 'fb', 'instagram': 'ig', 'youtube': 'yt'}[platform])
    x_contract(platform, placement, kind, media, manifest['title'], options)
    new_platform_contract(platform, placement, kind, media, manifest['title'], options, manifest['edition_id'], user,
                          boards)

    def fixed(key, value):
        require(key not in options or options[key] == value, 'conflicting placement/account option: ' + key)
        options[key] = value

    if platform == 'linkedin':
        urn = 'urn:li:organization:' + organization
        require(options.get('target_linkedin_page_id', urn) in {organization, urn},
                'LinkedIn organization does not match repository')
        options['target_linkedin_page_id'] = urn
        fixed('visibility', 'PUBLIC')
        if repo == 'Talonsturgill/alaska-ai-weekly' and kind == 'video':
            cta = SUBSCRIBE_CTA % 'li'
            comment = options.get('first_comment', cta)
            require(comment == cta or comment.startswith(cta + '\n\n'),
                    'conflicting placement/account option: first_comment')
            options['first_comment'] = comment

    else:
        require('target_linkedin_page_id' not in options and 'visibility' not in options,
                'LinkedIn options on another platform')
    if platform == 'facebook':
        expected_page = '2003130316607965' if user == 'alaska_ai' else '113073681274871'
        require(str(options.get('facebook_page_id', '')) == expected_page, 'verified bound Facebook Page ID required')
        fixed('facebook_media_type', 'STORIES' if placement == 'story' else ('VIDEO' if kind == 'video' else 'POSTS'))
        if kind == 'video':
            fixed('video_state', 'PUBLISHED')
    else:
        require(not any(k.startswith('facebook_') or k == 'video_state' for k in options), 'Facebook options on another platform')
    if platform == 'instagram':
        fixed('media_type', 'STORIES' if placement == 'story' else ('REELS' if kind == 'video' else 'IMAGE'))
    else:
        require('media_type' not in options, 'Instagram media_type on another platform')
    if platform == 'tiktok':
        fixed('post_mode', 'DIRECT_POST')
        fixed('privacy_level', 'PUBLIC_TO_EVERYONE')
    else:
        require('post_mode' not in options and 'privacy_level' not in options, 'TikTok options on another platform')
    if platform == 'youtube':
        fixed('privacyStatus', 'public')
        require(bool(options.get('youtube_description')), 'YouTube needs separate description')
    elif 'privacyStatus' in options:
        raise ValueError('YouTube privacy on another platform')
    fields = {'user': user, 'platform[]': platform, 'title': manifest['title'], **options}
    schedule = {}
    if user == 'alaska_ai':
        # Posting windows (owner, December 2nd, 2026). Every Alaska upload is scheduled into
        # its platform's best daily window in Alaska time. See scripts/post_windows.py.
        if series:
            schedule = x_series.plan(routine, manifest['segment_index'], now=CLOCK())
        else:
            schedule = post_windows.plan(platform, slot, placement, manifest['segment_index'], now=CLOCK())
    if schedule.get('scheduled_date'):
        # Scheduled uploads answer 202 with a job_id. Upload-Post's scheduler publishes them,
        # the same path the owner's scheduled X posts used on December 1st, 2026.
        fields['scheduled_date'] = schedule['scheduled_date']
    elif kind != 'document':
        fields['async_upload'] = True
    identity = {k: manifest[k] for k in ('repository', 'edition_id', 'user', 'platform', 'placement', 'segment_index')}
    return ENDPOINTS[kind][0], fields, media, identity


def transport(path, fields=None, media=(), media_field=None):
    """One curl invocation. Never follow redirects, read curlrc, or retry writes."""
    args = ['curl', '--disable', '--silent', '--show-error', '--retry', '0',
            '--connect-timeout', '30', '--max-time', '180', '--proto', '=https',
            '--request', 'POST' if fields is not None else 'GET',
            '--header', 'Accept: application/json', '--write-out', '\n%{http_code}']
    if fields is not None:
        for key, value in fields.items():
            value = str(value).lower() if isinstance(value, bool) else str(value)
            args += ['--form-string', key + '=' + value]
        for item in media:
            # curl form syntax needs quoted/escaped filenames, not shell quoting.
            path_value = str(Path(item['path']).resolve()).replace('\\', '\\\\').replace('"', '\\"')
            args += ['--form', media_field + '=@"' + path_value + '"']
    args.append(BASE + path)
    result = subprocess.run(args, capture_output=True, text=True, timeout=190, check=False)
    if result.returncode:
        # Do not expose curl stderr, proxy details or any request headers.
        raise RuntimeError('transport failed with curl exit ' + str(result.returncode))
    raw, status = result.stdout.rsplit('\n', 1)
    code = int(status)
    try:
        response = json.loads(raw)
    except (ValueError, TypeError):
        raise RuntimeError('non-JSON provider response; HTTP ' + str(code)) from None
    return code, response


def redact(value):
    """Keep reconciliation metadata, omit unnecessary account email addresses."""
    sensitive = {'user_email', 'access_token', 'refresh_token', 'api_key', 'token',
                 'authorization', 'client_secret', 'password', 'secret', 'session_cookie',
                 'session_token', 'id_token', 'cookie', 'set-cookie'}
    if isinstance(value, dict):
        return {key: redact(item) for key, item in value.items() if key.lower() not in sensitive}
    if isinstance(value, list):
        return [redact(item) for item in value]
    if isinstance(value, str) and value.startswith(('https://', 'http://')):
        parsed = urlsplit(value)
        query = parse_qsl(parsed.query, keep_blank_values=True)
        secret_query = sensitive | {'sig', 'signature', 'x-amz-signature', 'x-amz-credential',
                                    'x-amz-security-token', 'x-goog-signature', 'x-goog-credential'}
        if any(key.lower() in secret_query for key, _ in query):
            return urlunsplit((parsed.scheme, parsed.hostname or '', parsed.path, 'REDACTED', ''))
    return value


def read(route, query, send=transport):
    path, allowed = ROUTES[route]
    require(query.keys() <= allowed, 'unsupported read query')
    # X bills every read (post stats, media lists, comments) against the Upload-Post plan's shared
    # daily X allowance, the same one that pays for publishing. On December 7th, 2026 live X reads
    # used it up and 10 Texas and Alaska X posts failed with x_daily_budget_reached. Never read X live.
    require(str(query.get('platform', '')).lower() != 'x', 'X is never read live: reads spend the daily X posting budget')
    if route == 'status':
        require(len(query) == 1 and bool(next(iter(query.values()), '')), 'supply one request_id or job_id')
    if route == 'history':
        require(query.get('limit', '10') in {'10', '20', '50', '100'}, 'history limit must be 10, 20, 50 or 100')
        require(str(query.get('page', '1')).isdigit() and int(query.get('page', '1')) >= 1, 'history page must be positive')
    if route in {'facebook-pin', 'linkedin-pin'}:
        require(query.get('profile_username') in {'alaska_ai', 'default'}, 'bound profile required')
    if route == 'tiktok-settings':
        require(bool(query.get('profile')), 'TikTok profile required')
    if route == 'pinterest-boards':
        require(query.get('profile') in {'alaska_ai', 'default'}, 'bound profile required')
    if route == 'media':
        require(bool(query.get('user')) and bool(query.get('platform')), 'media user and platform required')
        if query['platform'] == 'linkedin':
            require(query.get('page_urn') in {'117084989', '78748279'}, 'bound LinkedIn organization required')
    if query:
        path += '?' + urlencode(query)
    status, response = send(path)
    return status, redact(response)


def sync_directory(path):
    fd = os.open(path, os.O_RDONLY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def write_json(stream, value):
    stream.write(canonical(value) + '\n')
    stream.flush()
    os.fsync(stream.fileno())


def save_local_receipt(receipt, info):
    temp = receipt.with_suffix('.response.tmp')
    with temp.open('x', encoding='utf-8') as stream:
        write_json(stream, info)
    os.replace(temp, receipt)
    sync_directory(receipt.parent)


def compact_receipt(info):
    """Public minimal recovery data; never persist raw provider content to Git."""
    result = {'state': info['state']}
    scheduled = info.get('scheduled_date')
    if isinstance(scheduled, str) and re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ', scheduled):
        result['scheduled_date'] = scheduled
    if 'http_status' in info:
        result['http_status'] = info['http_status']
    for key in ('request_id', 'job_id'):
        value = info.get(key)
        if isinstance(value, str) and re.fullmatch(r'[A-Za-z0-9_.:-]{1,256}', value):
            result[key] = value
    # Each request has exactly one bound platform. A synchronous provider result
    # may put its public identifiers directly or under a platform/results object.
    def visit(value):
        if isinstance(value, dict):
            for key, item in value.items():
                if key == 'platform_post_id' and isinstance(item, str) and re.fullmatch(r'[A-Za-z0-9_.:-]{1,256}', item):
                    result.setdefault(key, item)
                elif key == 'post_url' and isinstance(item, str):
                    url = urlsplit(item)
                    host = (url.hostname or '').lower()
                    allowed = ('facebook.com', 'instagram.com', 'linkedin.com', 'tiktok.com', 'youtube.com', 'youtu.be',
                               'x.com', 'twitter.com', 'threads.net', 'threads.com', 'bsky.app', 'pinterest.com',
                               'pin.it', 't.me', 'discord.com')
                    if (url.scheme == 'https' and not url.username and not url.password and
                            any(host == domain or host.endswith('.' + domain) for domain in allowed)
                            and redact(item) == item):
                        result.setdefault(key, item)
                elif isinstance(item, (dict, list)):
                    visit(item)
        elif isinstance(value, list):
            for item in value:
                visit(item)
    visit(info.get('response'))
    return result


def pinterest_boards(manifest, send=transport):
    """The live board list for an Alaska pin (read-only), else None."""
    if not (isinstance(manifest, dict) and manifest.get('platform') == 'pinterest'
            and manifest.get('user') == 'alaska_ai'):
        return None
    status, response = read('pinterest-boards', {'profile': 'alaska_ai'}, send=send)
    require(200 <= status < 300, 'Pinterest boards read failed with HTTP %d' % status)
    return response


def upload(manifest, receipt_dir, dry_run=False, send=transport, state_store=None, boards=None):
    if boards is None:
        boards = pinterest_boards(manifest, send)
    path, fields, media, identity = build(manifest, boards)
    receipt = Path(receipt_dir) / ('upload-post-' + digest(identity) + '.json')
    fingerprint = digest({'identity': identity, 'media_sha256': [m['sha256'] for m in media],
                          'media_type': manifest['media_type'], 'fields': fields})
    info = {'identity': identity, 'fingerprint': fingerprint, 'endpoint': path,
            'receipt': str(receipt), 'state': 'UNKNOWN',
            'started_at': datetime.now(timezone.utc).isoformat()}
    if fields.get('scheduled_date'):
        # Accepted means queued for this time, not published. Verify after it passes.
        info['scheduled_date'] = fields['scheduled_date']
    if dry_run:
        return {**info, 'state': 'DRY_RUN', 'fields': fields, 'media': media}
    require(receipt.parent.is_dir(), 'existing edition scratch directory required')
    if STORY_GUARD is not None:
        verdict = STORY_GUARD(manifest, fields, receipt_dir, send)
        info['story_guard'] = verdict['verdict'] if verdict else 'not checked: exempt or not Alaska'
    # Local receipts from older runs still block automatic re-submission. The
    # remote intent is created first so a rejected CAS cannot leave a misleading
    # local network-attempt marker; no POST is possible without that durable claim.
    require(not receipt.exists() and not receipt.is_symlink(),
            'delivery already attempted; reconcile existing receipt/history, never resubmit')
    store = state_store or GitState(Path(__file__).resolve().parents[1], manifest['repository'])
    claim = store.claim(identity, fingerprint)
    info['social_claim'] = claim
    # A crash or local-write failure here leaves the remote UNKNOWN intent intact.
    # Another container must reconcile it, never take over or repeat the POST.
    with receipt.open('x', encoding='utf-8') as stream:
        write_json(stream, info)
    sync_directory(receipt.parent)
    try:
        build(manifest, boards)  # Verify bytes again after remote claim latency.
        code, response = send(path, fields, media, ENDPOINTS[manifest['media_type']][1])
        info.update(http_status=code, response=redact(response))
        info['state'] = 'ACCEPTED' if 200 <= code < 300 else 'UNKNOWN'
        if isinstance(response, dict):
            for key in ('request_id', 'job_id'):
                if response.get(key):
                    info[key] = response[key]
    except (RuntimeError, OSError, ValueError, subprocess.TimeoutExpired) as error:
        info['error'] = type(error).__name__ + ': transport outcome uncertain; reconcile before retry'
    # Retain the returned request ID before any slower Git metadata operation.
    info['remote_receipt_saved'] = False
    save_local_receipt(receipt, info)
    # Remote response persistence may retry only metadata CAS, never the POST.
    # If it fails, retain local evidence and the durable remote UNKNOWN intent.
    try:
        store.save_result(claim, compact_receipt(info))
        info['remote_receipt_saved'] = True
    except (RuntimeError, OSError, ValueError, subprocess.TimeoutExpired):
        info['remote_receipt_saved'] = False
        info['durability_error'] = 'Remote receipt uncertain; preserve local response and reconcile original request. Never resubmit.'
    save_local_receipt(receipt, info)
    return info


def connected_status(user, send=transport):
    """Read users (and Pinterest boards when Pinterest is connected). Never writes."""
    status, users = read('users', {}, send=send)
    require(200 <= status < 300, 'users read failed with HTTP %d' % status)
    result = account_status(users, user)
    boards = None
    if result['pinterest']['state'] == 'CONNECTED':
        status, response = read('pinterest-boards', {'profile': user}, send=send)
        boards = response if 200 <= status < 300 else None
    return new_platform_status(users, user, boards)


def mark_paid_published():
    """A post went out, so this run's paid Gemini outputs shipped (owner, December 8th, 2026: a run
    that paid must publish). Never blocks or fails the upload."""
    try:
        import paid_outputs
        paid_outputs.mark_published()
    except Exception as error:  # noqa: BLE001
        print('paid_outputs: could not mark this run published (%s)' % type(error).__name__, file=sys.stderr)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='command', required=True)
    get = sub.add_parser('read')
    get.add_argument('route', choices=ROUTES)
    get.add_argument('--query', action='append', default=[], metavar='KEY=VALUE')
    post = sub.add_parser('upload')
    post.add_argument('--manifest', required=True)
    post.add_argument('--receipt-dir', required=True)
    post.add_argument('--dry-run', action='store_true')
    connected = sub.add_parser('connected', help='Read-only: which of Threads, Bluesky, Pinterest, Telegram and Discord can post now')
    connected.add_argument('--repository', required=True, choices=BRANDS)
    state = sub.add_parser('state')
    state.add_argument('--repository', required=True, choices=BRANDS)
    state.add_argument('--edition-id')
    state.add_argument('--initialize', action='store_true', help='Verify/create only the separate empty social state branch; never publish')
    args = parser.parse_args()
    try:
        if args.command == 'state':
            store = GitState(Path(__file__).resolve().parents[1], args.repository)
            if args.initialize:
                store.initialize()
            print(canonical(store.records(args.edition_id)))
            return 0
        if args.command == 'connected':
            print(canonical(connected_status(BRANDS[args.repository][0])))
            return 0
        if args.command == 'read':
            pairs = [item.split('=', 1) for item in args.query]
            require(all(len(item) == 2 for item in pairs), 'query must be KEY=VALUE')
            require(len(dict(pairs)) == len(pairs), 'duplicate query key')
            status, response = read(args.route, dict(pairs))
            print(canonical({'http_status': status, 'response': response}))
            return 0 if 200 <= status < 300 else 2
        result = upload(json.loads(Path(args.manifest).read_text()), args.receipt_dir, args.dry_run)
        print(canonical(result))
        if result['state'] == 'ACCEPTED':
            mark_paid_published()
        return 0 if result['state'] == 'DRY_RUN' else 3  # 3 = reconciliation required, not publication success
    except (ValueError, OSError, RuntimeError, subprocess.TimeoutExpired) as error:
        print('BLOCKED: ' + str(error), file=sys.stderr)
        return 2


if __name__ == '__main__':
    sys.exit(main())
