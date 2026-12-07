#!/usr/bin/env python3
"""Offline regression tests. No live provider calls or publishing."""
import copy
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch
import upload_post_rest as rest
import story_guard
# The seven day story rule reads live history; StoryGuardHookTests covers it with a fake. Every
# other test here runs with the hook off so no test reads the network.
rest.STORY_GUARD = None

FIXTURES = tempfile.TemporaryDirectory()
MEDIA = Path(FIXTURES.name) / 'released.mp4'
MEDIA.write_bytes(b'released')
SECOND = Path(FIXTURES.name) / 'second.jpg'
SECOND.write_bytes(b'second')
SHA = rest.file_hash(MEDIA)
SECOND_SHA = rest.file_hash(SECOND)


# A full post, the length the caption gate wants on LinkedIn and Facebook (scripts/caption_gate.py).
# It opens with a hard number, the number-first rule (scripts/caption_gate.py rule 9).
FULL_POST = ('The state conveyed about 6,800 acres north of Houston to AIDEA in November at no cost, '
             'and the city pause on new permits cannot reach that land. The Mat-Su Borough Assembly '
             'heard from residents on December 1 about data center limits, and no vote was taken. '
             'The new governor takes office Monday and has said he backs a moratorium until the '
             'Legislature writes rules. The next Assembly meeting is the place to watch for a vote.')

# A short Instagram caption, under the 55 word cap (scripts/caption_gate.py rule 10).
SHORT_POST = ('About 6,800 acres north of Houston went to AIDEA in November at no cost. The Mat-Su '
              'Assembly has no data center rules yet and the new governor backs a moratorium.')


def manifest(platform='facebook', kind='video', placement='feed', repo='TexasAIDispatch'):
    alaska = repo.startswith('alaska')
    return {'repository': 'Talonsturgill/' + repo, 'edition_id': '2026-11-10',
            'user': 'alaska_ai' if alaska else 'default', 'platform': platform,
            'placement': placement, 'segment_index': 0, 'media_type': kind,
            'media': [{'path': str(MEDIA), 'sha256': SHA}],
            'title': FULL_POST if alaska and platform in ('facebook', 'linkedin') else '90 seconds on the released daily edition',
            'options': {'facebook_page_id': '2003130316607965' if alaska else '113073681274871'} if platform == 'facebook' else {}}


class MemoryState:
    def __init__(self):
        self.entries = {}
        self.results = {}

    def claim(self, identity, fingerprint):
        key = rest.digest(identity)
        if key in self.entries:
            raise ValueError('existing durable intent')
        claim = {'key': key, 'owner': 'unique-owner', 'fingerprint': fingerprint}
        self.entries[key] = claim
        return claim

    def save_result(self, claim, receipt):
        self.results[claim['key']] = receipt


class RestTests(unittest.TestCase):
    def test_x_is_never_read_live(self):
        # Dec 7th, 2026: live X reads spent the shared daily X budget and X posts failed.
        def send(path, *a, **k): raise AssertionError('no X read may reach Upload-Post')
        for route, query in (('media', {'user': 'alaska_ai', 'platform': 'x'}),
                             ('media', {'user': 'default', 'platform': 'X'})):
            with self.assertRaisesRegex(ValueError, 'X is never read live'):
                rest.read(route, query, send)

    def setUp(self):
        self.remote = MemoryState()
        mock = patch.object(rest, 'GitState', return_value=self.remote)
        mock.start()
        self.addCleanup(mock.stop)

    def test_facebook_full_video_is_explicit(self):
        path, fields, _, _ = rest.build(manifest())
        self.assertEqual(path, '/upload')
        self.assertEqual(fields['facebook_media_type'], 'VIDEO')
        self.assertEqual(fields['video_state'], 'PUBLISHED')
        self.assertEqual(fields['platform[]'], 'facebook')

    def test_reels_cannot_override_facebook_feed(self):
        m = manifest(); m['options']['facebook_media_type'] = 'REELS'
        with self.assertRaises(ValueError): rest.build(m)

    def test_facebook_needs_verified_page(self):
        m = manifest(); m['options'] = {}
        with self.assertRaises(ValueError): rest.build(m)

    def test_all_brand_bindings(self):
        for repo, (user, org, kind) in rest.BRANDS.items():
            m = manifest('linkedin', 'video' if kind == 'video' else 'document', repo=repo.split('/')[1])
            _, fields, _, _ = rest.build(m)
            self.assertEqual(fields['user'], user)
            self.assertEqual(fields['target_linkedin_page_id'], 'urn:li:organization:' + org)
            self.assertEqual(fields['visibility'], 'PUBLIC')
            m['user'] = 'other'
            with self.assertRaises(ValueError): rest.build(m)

    def test_bound_linkedin_numeric_and_urn_normalize(self):
        for selector in ('78748279', 'urn:li:organization:78748279'):
            for repo, kind in [('TexasAIDispatch', 'video'), ('TexasAIDocket', 'document')]:
                m = manifest('linkedin', kind, repo=repo)
                m['options']['target_linkedin_page_id'] = selector
                self.assertEqual(rest.build(m)[1]['target_linkedin_page_id'], 'urn:li:organization:78748279')
        m['options']['target_linkedin_page_id'] = 'urn:li:organization:117084989'
        with self.assertRaises(ValueError): rest.build(m)

    def test_read_only_pins_and_email_redaction(self):
        for route in ('linkedin-pin', 'facebook-pin'):
            code, response = rest.read(route, {'profile_username': 'default'},
                                      send=lambda path: (200, {'user_email': 'private', 'selected_page_id': 'bound'}))
            self.assertEqual(response, {'selected_page_id': 'bound'})
            with self.assertRaises(ValueError): rest.read(route, {'profile_username': 'other'})
        response = {'history': [{'user_email': 'private', 'post_caption': 'copy', 'request_id': 'r1'}]}
        self.assertEqual(rest.redact(response)['history'][0], {'post_caption': 'copy', 'request_id': 'r1'})
        self.assertIn('user_email', response['history'][0])

    def test_unexpected_credentials_and_signed_urls_redacted(self):
        data = {'request_id': 'r1', 'job_id': 'j1', 'privacy_level': 'PUBLIC_TO_EVERYONE',
                'result': {'access_token': 'secret', 'Authorization': 'secret',
                           'refresh_token': 'secret', 'api_key': 'secret',
                           'url': 'https://storage.example/file?X-Amz-Signature=secret'},
                'post_url': 'https://facebook.com/story.php?story_fbid=123&id=456'}
        clean = rest.redact(data)
        self.assertNotIn('secret', json.dumps(clean))
        self.assertEqual(clean['post_url'], data['post_url'])
        self.assertEqual(clean['request_id'], 'r1')
        self.assertEqual(clean['privacy_level'], 'PUBLIC_TO_EVERYONE')

    def test_alaska_linkedin_video_routes_website_to_first_comment_only(self):
        m = manifest('linkedin', repo='alaska-ai-weekly')
        fields = rest.build(m)[1]
        self.assertEqual(fields['title'], m['title'])
        self.assertEqual(fields['first_comment'], rest.SUBSCRIBE_CTA % 'li')
        self.assertIn('https://alaskaaihq.com/subscribe/?c=li', fields['first_comment'])
        m['options']['first_comment'] = 'Wrong comment'
        with self.assertRaisesRegex(ValueError, 'conflicting placement/account option: first_comment'):
            rest.build(m)
        for field in ('title', 'description', 'linkedin_description'):
            for url in ('https://alaskaaihq.com/', 'AlaskaAIHQ.com', 'https://bit.ly/other'):
                with self.subTest(field=field, url=url):
                    m = manifest('linkedin', repo='alaska-ai-weekly')
                    (m if field == 'title' else m['options'])[field] = 'More updates at ' + url
                    with self.assertRaisesRegex(ValueError, 'body must be link-free'):
                        rest.build(m)

    def test_alaska_public_copy_and_comment_policy_at_upload_boundary(self):
        for platform, kind, placement in (
            ('facebook', 'video', 'feed'), ('facebook', 'video', 'story'),
            ('instagram', 'video', 'feed'), ('instagram', 'video', 'story'),
            ('tiktok', 'video', 'feed'), ('linkedin', 'video', 'feed'),
            ('youtube', 'video', 'feed'),
        ):
            m = manifest(platform, kind, placement, repo='alaska-ai-weekly')
            if platform == 'youtube':
                m['options']['youtube_description'] = 'The project costs $4.2 million.'
            if platform == 'tiktok' or placement == 'story':
                m['options']['first_comment'] = 'https://outside.example/post'
            calls = []
            def send(*args):
                calls.append(args)
                return 200, {'success': True, 'request_id': 'verified-test'}
            with self.subTest(platform=platform, placement=placement), tempfile.TemporaryDirectory() as d:
                for field in ('title', *(f for f in rest.PUBLIC_COPY_FIELDS if f in rest.OPTIONS[kind])):
                    for url in ('AlaskaAIHQ.com', '[source](https://e.example/f)', 'bit.ly/example', 'www.example.net'):
                        broken = copy.deepcopy(m)
                        (broken if field == 'title' else broken['options'])[field] = 'Read ' + url
                        with self.assertRaisesRegex(ValueError, 'body must be link-free'):
                            rest.upload(broken, d, send=send, state_store=MemoryState())
                self.assertEqual(calls, [])
                self.assertEqual(list(Path(d).iterdir()), [])
                rest.upload(m, d, send=send, state_store=MemoryState())
                fields = calls[0][1]
                self.assertFalse(any(rest.PUBLIC_URL.search(fields.get(f, ''))
                                     for f in ('title', *rest.PUBLIC_COPY_FIELDS)))
                if placement == 'feed' and platform != 'tiktok':
                    self.assertIn('https://alaskaaihq.com/', fields.get('linkedin_first_comment', fields.get('first_comment', '')))
                else:
                    self.assertNotIn('first_comment', fields)
                    self.assertNotIn('linkedin_first_comment', fields)

    def test_wrong_organization_refused(self):
        m = manifest('linkedin'); m['options']['target_linkedin_page_id'] = '117084989'
        with self.assertRaises(ValueError): rest.build(m)

    def test_unknown_platform_and_batch_refused(self):
        for platform in ('reddit', ['facebook', 'linkedin']):
            m = manifest(); m['platform'] = platform
            with self.assertRaises((ValueError, TypeError)): rest.build(m)

    def test_stories_have_explicit_placement(self):
        for platform, key in [('facebook', 'facebook_media_type'), ('instagram', 'media_type')]:
            m = manifest(platform, placement='story')
            self.assertEqual(rest.build(m)[1][key], 'STORIES')
            m['media'] *= 2
            with self.assertRaises(ValueError): rest.build(m)

    def test_no_story_on_linkedin(self):
        with self.assertRaises(ValueError): rest.build(manifest('linkedin', placement='story'))

    def test_instagram_photo_carousel_enum_and_order(self):
        m = manifest('instagram', 'photos', repo='TexasAIDocket')
        m['media'].append({'path': str(SECOND), 'sha256': SECOND_SHA})
        path, fields, media, _ = rest.build(m)
        self.assertEqual(path, '/upload_photos')
        self.assertEqual(fields['media_type'], 'IMAGE')
        self.assertEqual(media[1]['sha256'], SECOND_SHA)
        m['options']['media_type'] = 'CAROUSEL'
        with self.assertRaises(ValueError): rest.build(m)

    def test_youtube_photos_refused(self):
        with self.assertRaises(ValueError): rest.build(manifest('youtube', 'photos', repo='TexasAIDocket'))

    def test_document_has_only_document_schema(self):
        m = manifest('linkedin', 'document', repo='TexasAIDocket')
        path, fields, _, _ = rest.build(m)
        self.assertEqual(path, '/upload_document')
        self.assertNotIn('async_upload', fields)
        m['options']['first_comment'] = 'test'
        with self.assertRaises(ValueError): rest.build(m)

    def test_tiktok_public_not_draft(self):
        m = manifest('tiktok')
        fields = rest.build(m)[1]
        self.assertEqual(fields['post_mode'], 'DIRECT_POST')
        self.assertEqual(fields['privacy_level'], 'PUBLIC_TO_EVERYONE')
        m['options']['post_mode'] = 'MEDIA_UPLOAD'
        with self.assertRaises(ValueError): rest.build(m)

    def test_youtube_separate_description(self):
        m = manifest('youtube')
        with self.assertRaises(ValueError): rest.build(m)
        m['options']['youtube_description'] = 'Read more at https://texasaidocket.com/'
        self.assertEqual(rest.build(m)[1]['privacyStatus'], 'public')

    def test_unknown_options_and_headers_refused(self):
        for option in ('Authorization', 'api_key', 'scheduled_date', 'add_to_queue', 'platformOptions'):
            m = manifest(); m['options'][option] = 'bad'
            with self.assertRaises(ValueError): rest.build(m)

    def test_local_hash_verified_before_send(self):
        with tempfile.TemporaryDirectory() as d:
            path = Path(d) / 'a.mp4'; path.write_bytes(b'video')
            m = manifest(); m['media'] = [{'path': str(path), 'sha256': hashlib.sha256(b'video').hexdigest()}]
            rest.build(m)
            path.write_bytes(b'changed')
            with self.assertRaises(ValueError): rest.build(m)

    def test_signed_or_credential_media_url_refused(self):
        for url in ('http://example.com/a', 'https://a:b@example.com/a', 'https://example.com/a?sig=secret', 'https://api.upload-post.com/a'):
            m = manifest(); m['media'][0]['url'] = url
            with self.assertRaises(ValueError): rest.build(m)

    def test_dry_run_does_not_write_or_send(self):
        with tempfile.TemporaryDirectory() as d:
            result = rest.upload(manifest(), d, True, send=lambda *a: self.fail('network'))
            self.assertEqual(result['state'], 'DRY_RUN')
            self.assertEqual(list(Path(d).iterdir()), [])

    def test_intent_durable_before_send_and_accepted_not_published(self):
        with tempfile.TemporaryDirectory() as d:
            def send(*args):
                self.assertEqual(json.loads(next(Path(d).glob('*.json')).read_text())['state'], 'UNKNOWN')
                return 200, {'request_id': 'r1', 'success': True}
            result = rest.upload(manifest(), d, send=send)
            self.assertEqual(result['state'], 'ACCEPTED')
            self.assertEqual(result['request_id'], 'r1')
            saved = json.loads(Path(result['receipt']).read_text())
            self.assertEqual(saved, result)

    def test_changed_copy_and_media_cannot_repeat_logical_delivery(self):
        with tempfile.TemporaryDirectory() as d:
            rest.upload(manifest(), d, send=lambda *a: (200, {'request_id': 'r1'}))
            m = manifest(); m['title'] = 'Changed'; m['media'][0] = {'path': str(SECOND), 'sha256': SECOND_SHA}
            with self.assertRaises(ValueError): rest.upload(m, d, send=lambda *a: self.fail('duplicate send'))

    def test_timeout_is_unknown_and_cannot_repeat(self):
        with tempfile.TemporaryDirectory() as d:
            def send(*a): raise subprocess.TimeoutExpired('curl', 190)
            self.assertEqual(rest.upload(manifest(), d, send=send)['state'], 'UNKNOWN')
            with self.assertRaises(ValueError): rest.upload(manifest(), d, send=send)

    def test_500_is_unknown_not_failed(self):
        with tempfile.TemporaryDirectory() as d:
            result = rest.upload(manifest(), d, send=lambda *a: (500, {'error': 'server'}))
            self.assertEqual(result['state'], 'UNKNOWN')
            self.assertEqual(result['response']['error'], 'server')

    def test_empty_crash_receipt_blocks_retry(self):
        with tempfile.TemporaryDirectory() as d:
            preview = rest.upload(manifest(), d, True)
            Path(preview['receipt']).touch()
            with self.assertRaises(ValueError): rest.upload(manifest(), d, send=lambda *a: self.fail('send'))

    def test_segment_receipts_are_distinct(self):
        with tempfile.TemporaryDirectory() as d:
            m = manifest(placement='story')
            first = rest.upload(m, d, True)
            m['segment_index'] = 1
            self.assertNotEqual(first['receipt'], rest.upload(m, d, True)['receipt'])

    def test_read_routes_use_exact_query_contract(self):
        cases = [('tiktok-settings', {'profile': 'default'}),
                 ('media', {'user': 'default', 'platform': 'linkedin', 'page_urn': '78748279'}),
                 ('history', {'page': '2', 'limit': '100'}), ('status', {'request_id': 'r1'})]
        for route, query in cases:
            rest.read(route, query, send=lambda path: (200, {'path': path}))
        for route, query in [('tiktok-settings', {'user': 'default'}), ('media', {'user': 'default', 'platform': 'linkedin'}), ('status', {}), ('history', {'limit': '1'})]:
            with self.assertRaises(ValueError): rest.read(route, query, send=lambda *a: self.fail('network'))

    def test_remote_claim_exists_before_post(self):
        with tempfile.TemporaryDirectory() as d:
            def send(*args):
                self.assertEqual(len(self.remote.entries), 1)
                return 200, {'request_id': 'r1'}
            result = rest.upload(manifest(), d, send=send)
            self.assertTrue(result['remote_receipt_saved'])
            self.assertEqual(next(iter(self.remote.results.values()))['request_id'], 'r1')

    def test_remote_claim_failure_never_posts(self):
        with tempfile.TemporaryDirectory() as d:
            with patch.object(self.remote, 'claim', side_effect=RuntimeError('uncertain push')):
                with self.assertRaises(RuntimeError):
                    rest.upload(manifest(), d, send=lambda *a: self.fail('POST after failed claim'))
            self.assertEqual(list(Path(d).glob('*.json')), [])

    def test_fresh_container_existing_remote_claim_blocks(self):
        with tempfile.TemporaryDirectory() as first, tempfile.TemporaryDirectory() as second:
            rest.upload(manifest(), first, send=lambda *a: (200, {'request_id': 'r1'}))
            with self.assertRaises(ValueError):
                rest.upload(manifest(), second, send=lambda *a: self.fail('duplicate POST'))

    def test_remote_receipt_failure_keeps_local_id_without_post_retry(self):
        calls = []
        with tempfile.TemporaryDirectory() as d:
            def send(*args):
                calls.append(args)
                return 200, {'request_id': 'r1', 'user_email': 'private'}
            with patch.object(self.remote, 'save_result', side_effect=RuntimeError('uncertain push')):
                result = rest.upload(manifest(), d, send=send)
            self.assertEqual(len(calls), 1)
            self.assertFalse(result['remote_receipt_saved'])
            self.assertEqual(result['request_id'], 'r1')
            self.assertEqual(json.loads(Path(result['receipt']).read_text())['request_id'], 'r1')

    def test_request_id_is_local_before_remote_receipt_write(self):
        with tempfile.TemporaryDirectory() as d:
            def save(claim, compact):
                local = json.loads(next(Path(d).glob('*.json')).read_text())
                self.assertEqual(local['request_id'], 'r1')
                self.assertFalse(local['remote_receipt_saved'])
                raise RuntimeError('interrupted metadata write')
            with patch.object(self.remote, 'save_result', side_effect=save):
                result = rest.upload(manifest(), d, send=lambda *a: (200, {'request_id': 'r1'}))
            self.assertEqual(result['request_id'], 'r1')

    def test_remote_receipt_contains_no_caption_paths_or_raw_errors(self):
        info = {'state': 'ACCEPTED', 'http_status': 200, 'request_id': 'r1',
                'receipt': '/private/local.json', 'response': {'caption': 'PRIVATE COPY',
                'error': 'PRIVATE ERROR', 'user_email': 'PRIVATE EMAIL', 'results': {
                'facebook': {'platform_post_id': '123_456', 'post_url': 'https://facebook.com/123_456'}}}}
        result = rest.compact_receipt(info)
        self.assertEqual(result, {'state': 'ACCEPTED', 'http_status': 200, 'request_id': 'r1',
                                 'platform_post_id': '123_456', 'post_url': 'https://facebook.com/123_456'})
        self.assertNotIn('PRIVATE', json.dumps(result))

    def test_transport_no_auth_no_redirect_no_retry_and_literal_caption(self):
        completed = subprocess.CompletedProcess([], 0, '{"request_id":"r1"}\n200', '')
        with patch.object(rest.subprocess, 'run', return_value=completed) as run:
            rest.transport('/upload', {'title': '@not-a-file', 'platform[]': 'facebook'},
                           [{'path': str(MEDIA), 'sha256': SHA}], 'video')
        args = run.call_args.args[0]
        self.assertEqual(args[:2], ['curl', '--disable'])
        self.assertNotIn('--location', args)
        self.assertEqual(args[args.index('--retry') + 1], '0')
        self.assertEqual([args[i + 1] for i, v in enumerate(args) if v == '--header'], ['Accept: application/json'])
        self.assertIn('title=@not-a-file', args)
        self.assertEqual(args[-1], rest.BASE + '/upload')

    def test_transport_nonjson_is_uncertain(self):
        completed = subprocess.CompletedProcess([], 0, '<html>error</html>\n502', '')
        with patch.object(rest.subprocess, 'run', return_value=completed):
            with self.assertRaises(RuntimeError): rest.transport('/uploadposts/users')


class XProbeTests(unittest.TestCase):
    def test_missing_ffprobe_refuses_cleanly(self):
        with patch.object(rest.subprocess, 'run', side_effect=FileNotFoundError('ffprobe')):
            with self.assertRaises(ValueError): rest.x_video_seconds('clip.mp4')


class XTests(unittest.TestCase):
    """X (Twitter) posts, added 2026-11-30. Offline; the video probe is stubbed."""

    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        self.slides = []
        for n in range(9):
            path = Path(self.dir.name) / ('slide-%02d.jpg' % (n + 1))
            path.write_bytes(b'slide %d' % n)
            self.slides.append({'path': str(path), 'sha256': rest.file_hash(path)})
        film = Path(self.dir.name) / 'film.mp4'
        film.write_bytes(b'film')
        self.film = [{'path': str(film), 'sha256': rest.file_hash(film)}]
        probe = patch.object(rest, 'x_video_seconds', return_value=58.0)
        self.probe = probe.start()
        self.addCleanup(probe.stop)

    def routes(self):
        for repo, (user, _, routine) in rest.BRANDS.items():
            yield repo, user, routine

    def x_manifest(self, repo, user, routine, title='3 Texas desks just put AI on the grid.', **options):
        kind = 'video' if routine == 'video' else 'photos'
        media = self.film if kind == 'video' else self.slides[:4]
        return {'repository': repo, 'edition_id': '2026-11-30', 'user': user, 'platform': 'x',
                'placement': 'feed', 'segment_index': 0, 'media_type': kind, 'media': media,
                'title': title, 'options': dict(options)}

    def test_x_post_builds_for_every_route(self):
        for repo, user, routine in self.routes():
            path, fields, _, identity = rest.build(self.x_manifest(repo, user, routine))
            self.assertEqual(fields['platform[]'], 'x')
            self.assertEqual(fields['user'], user)
            self.assertEqual(identity['platform'], 'x')
            self.assertNotIn('first_comment', fields)
            self.assertEqual(path, '/upload' if routine == 'video' else '/upload_photos')

    def test_x_never_sends_a_first_comment(self):
        for repo, user, routine in self.routes():
            m = self.x_manifest(repo, user, routine, first_comment='More on the record.')
            _, fields, _, _ = rest.build(m)
            self.assertNotIn('first_comment', fields)

    def test_alaska_linkedin_org_tags_only_verified_and_only_on_linkedin(self):
        tagged = FULL_POST + '\n\nThe @[Alaska Railroad](urn:li:organization:97969) board voted.\n\n#AlaskaAI'
        calls = []
        def send(*args):
            calls.append(args)
            return 200, {'success': True, 'request_id': 'verified-test'}
        with tempfile.TemporaryDirectory() as d:
            m = manifest('linkedin', repo='alaska-ai-weekly')
            m['title'] = tagged
            rest.upload(m, d, send=send, state_store=MemoryState())
            self.assertEqual(calls[0][1]['title'], tagged)
        refused = {
            'unverified': 'The @[Someone](urn:li:organization:1) board voted.',
            'inexact name': 'The @[Alaska railroad](urn:li:organization:97969) board voted.',
            'own page': 'The @[Alaska AI](urn:li:organization:117084989) board voted.',
            'person': 'The @[Someone](urn:li:person:12345) board voted.',
            'twice': '@[Alaska Railroad](urn:li:organization:97969) and @[Alaska Railroad](urn:li:organization:97969).',
            'malformed': 'The @[Alaska Railroad](urn:li:organization:97969 board voted.',
        }
        for label, text in refused.items():
            with self.subTest(label=label), tempfile.TemporaryDirectory() as d:
                m = manifest('linkedin', repo='alaska-ai-weekly')
                m['title'] = FULL_POST + '\n\n' + text
                with self.assertRaisesRegex(ValueError, 'organization tag refused'):
                    rest.upload(m, d, send=send, state_store=MemoryState())
        for platform, placement in (('facebook', 'feed'), ('instagram', 'story'), ('tiktok', 'feed'), ('youtube', 'feed')):
            with self.subTest(platform=platform), tempfile.TemporaryDirectory() as d:
                m = manifest(platform, placement=placement, repo='alaska-ai-weekly')
                m['title'] = tagged
                if platform == 'youtube':
                    m['options']['youtube_description'] = 'Plain description.'
                with self.assertRaisesRegex(ValueError, 'only in LinkedIn text'):
                    rest.upload(m, d, send=send, state_store=MemoryState())
        self.assertEqual(len(calls), 1)

    def test_x_copy_rules(self):
        bad = ['x' * 281,
               'Read it at texasaidocket.com today',
               'Read it at https://example.org now',
               'A big day — for Texas',
               'Three things; all new',
               'The verdict: yes',
               'A new pattern in Austin',
               "It's not a pilot, it's a rollout",
               'Grid news #AI #Texas']
        for repo, user, routine in self.routes():
            for title in bad:
                with self.assertRaises(ValueError, msg=title):
                    rest.build(self.x_manifest(repo, user, routine, title=title))

    def test_x_weight_counts_wide_characters_double(self):
        self.assertEqual(rest.x_weight('abc'), 3)
        self.assertEqual(rest.x_weight('\U0001F916'), 2)
        for repo, user, routine in self.routes():
            rest.build(self.x_manifest(repo, user, routine, title='9' + 'a' * 279))
            with self.assertRaises(ValueError):
                rest.build(self.x_manifest(repo, user, routine, title='9' + 'a' * 278 + '\U0001F916'))

    def test_x_one_hashtag_is_allowed(self):
        for repo, user, routine in self.routes():
            rest.build(self.x_manifest(repo, user, routine, title='3 Texas desks put AI on the grid #TexasAI'))

    def test_x_deck_needs_a_layout_past_four_images(self):
        for repo, user, routine in self.routes():
            if routine == 'video':
                continue
            m = self.x_manifest(repo, user, routine)
            m['media'] = self.slides
            with self.assertRaises(ValueError):
                rest.build(m)
            m['options']['x_thread_image_layout'] = '1,4,4'
            if user == 'alaska_ai':
                # Alaska X posts are single posts (owner, December 2nd, 2026): no thread at all.
                with self.assertRaises(ValueError):
                    rest.build(m)
                m['media'] = self.slides[:4]
                with self.assertRaises(ValueError):
                    rest.build(m)
                m['options'] = {}
                rest.build(m)
                continue
            _, fields, _, _ = rest.build(m)
            self.assertEqual(fields['x_thread_image_layout'], '1,4,4')
            for layout in ('4,4', '0,4,4,1', '5,4', '1,4,3'):
                m['options']['x_thread_image_layout'] = layout
                with self.assertRaises(ValueError, msg=layout):
                    rest.build(m)

    def test_x_has_no_story_or_document(self):
        for repo, user, routine in self.routes():
            m = self.x_manifest(repo, user, routine)
            m['placement'] = 'story'
            with self.assertRaises(ValueError):
                rest.build(m)

    def test_x_video_length_and_layout_limits(self):
        for repo, user, routine in self.routes():
            if routine != 'video':
                continue
            self.probe.return_value = 141.0
            with self.assertRaises(ValueError):
                rest.build(self.x_manifest(repo, user, routine))
            self.probe.return_value = 140.0
            rest.build(self.x_manifest(repo, user, routine))
            with self.assertRaises(ValueError):
                rest.build(self.x_manifest(repo, user, routine, x_thread_image_layout='1'))

    def test_x_options_stay_on_x(self):
        for repo, user, routine in self.routes():
            m = self.x_manifest(repo, user, routine, x_thread_image_layout='4')
            m['platform'] = 'tiktok'
            with self.assertRaises(ValueError):
                rest.build(m)

    def test_x_receipt_keeps_an_x_permalink(self):
        info = {'state': 'ACCEPTED', 'response': {'results': {'x': {
            'platform_post_id': '1995000000000000000',
            'post_url': 'https://x.com/TexasAIDocket/status/1995000000000000000'}}}}
        receipt = rest.compact_receipt(info)
        self.assertEqual(receipt['post_url'], 'https://x.com/TexasAIDocket/status/1995000000000000000')


class NewPlatformProbeTests(unittest.TestCase):
    def test_missing_or_failed_ffprobe_refuses_cleanly(self):
        with patch.object(rest.subprocess, 'run', side_effect=FileNotFoundError('ffprobe')):
            with self.assertRaises(ValueError): rest.media_seconds('clip.mp4', 'Threads')
            with self.assertRaises(ValueError): rest.image_size('slide.jpg', 'Pinterest')
        with patch.object(rest.subprocess, 'run', side_effect=subprocess.TimeoutExpired('ffprobe', 60)):
            with self.assertRaises(ValueError): rest.media_seconds('clip.mp4', 'Threads')
        for stdout, code in (('N/A\n', 0), ('', 0), ('12.0\n', 1), ('nan\n', 0)):
            done = subprocess.CompletedProcess([], code, stdout=stdout, stderr='')
            with patch.object(rest.subprocess, 'run', return_value=done):
                with self.assertRaises(ValueError, msg=stdout): rest.media_seconds('clip.mp4', 'Bluesky')
        done = subprocess.CompletedProcess([], 0, stdout='1080\n1350\n', stderr='')
        with patch.object(rest.subprocess, 'run', return_value=done):
            self.assertEqual(rest.image_size('slide.jpg', 'Pinterest'), (1080, 1350))


class NewPlatformTests(unittest.TestCase):
    """Threads, Bluesky, Pinterest, Telegram and Discord, added 2026-12-01. Offline; probes stubbed."""

    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        self.slides = []
        for n in range(10):
            path = Path(self.dir.name) / ('slide-%02d.jpg' % (n + 1))
            path.write_bytes(b'slide %d' % n)
            self.slides.append({'path': str(path), 'sha256': rest.file_hash(path)})
        film = Path(self.dir.name) / 'film.mp4'
        film.write_bytes(b'film')
        self.film = [{'path': str(film), 'sha256': rest.file_hash(film)}]
        cut = Path(self.dir.name) / rest.PINTEREST_FILM
        cut.write_bytes(b'cut')
        self.pinterest_film = [{'path': str(cut), 'sha256': rest.file_hash(cut)}]
        seconds = patch.object(rest, 'media_seconds', return_value=128.0)
        self.seconds = seconds.start()
        self.addCleanup(seconds.stop)
        size = patch.object(rest, 'image_size', return_value=(1080, 1350))
        self.size = size.start()
        self.addCleanup(size.stop)
        # Alaska pins (owner, December 6th, 2026): designed 1000 x 1500 covers, the film's own page
        # and a board per subject from the live board list.
        self.pins = []
        for n in range(5):
            path = Path(self.dir.name) / ('pin-%02d.jpg' % (n + 1))
            path.write_bytes((rest.PIN_DESIGN_MARK if n == 0 else b'') + b' pin %d' % n)
            self.pins.append({'path': str(path), 'sha256': rest.file_hash(path)})
        self.record = Path(self.dir.name) / 'out' / 'dispatch' / 'feed_entry.json'
        record = patch.object(rest, 'FEED_RECORD', self.record)
        record.start()
        self.addCleanup(record.stop)
        archive = patch.object(rest, 'ARCHIVE_ROOT', Path(self.dir.name) / 'docs' / 'archive')
        archive.start()
        self.addCleanup(archive.stop)
        self.boards = {'success': True, 'boards': [
            {'id': '987654321098765432', 'name': 'Alaska AI'},
            {'id': '257760847362354035', 'name': 'Alaska Data Centers'},
            {'id': '257760847362354036', 'name': 'Alaska Power and Energy'},
            {'id': '257760847362354037', 'name': 'Alaska Science and Ocean Tech'},
            {'id': '257760847362354038', 'name': 'AI Policy in Alaska'},
            {'id': '257760847362354039', 'name': 'AI in Alaska Government'}]}
        original = rest.build
        built = patch.object(rest, 'build', lambda m, boards=None: original(m, self.boards if boards is None else boards))
        built.start()
        self.addCleanup(built.stop)

    auto_size = True  # an Alaska image pin probes as 1000 x 1500 unless a test sets its own size

    def pin_size(self, path, name):
        return (1000, 1500) if Path(path).name.startswith('pin-') else (1080, 1350)

    def write_record(self, **record):
        self.record.parent.mkdir(parents=True, exist_ok=True)
        self.record.write_text(json.dumps(record))

    def routes(self):
        for repo, (user, _, routine) in rest.BRANDS.items():
            yield repo, user, routine

    def big(self, name, megabytes):
        path = Path(self.dir.name) / name
        with path.open('wb') as stream:
            stream.truncate(int(megabytes * rest.MB))
        return [{'path': str(path), 'sha256': rest.file_hash(path)}]

    def post(self, platform, repo, user, routine, title='3 Anchorage seats put AI on the borough agenda.', media=None,
             keep_title=False, **options):
        kind = 'video' if routine == 'video' else 'photos'
        alaska_pin = platform == 'pinterest' and user == 'alaska_ai'
        if media is None:
            media = self.film if kind == 'video' else self.slides[:5 if platform == 'pinterest' else 10]
            if kind == 'video' and alaska_pin:
                media = self.pinterest_film
            elif alaska_pin:
                media = self.pins
        if alaska_pin and kind == 'photos' and self.auto_size and not self.size.side_effect:
            self.size.side_effect = self.pin_size
        if platform == 'pinterest':
            options.setdefault('pinterest_board_id', '987654321098765432')
        if alaska_pin and not keep_title:
            # An Alaska pin title opens with the search words. Keep each generic test title's own
            # content (and, for a long one, its length) behind them.
            if not title.lower().startswith('alaska'):
                title = ('Alaska ' + title)[:len(title)] if len(title) > 60 else 'Alaska ' + title
        if alaska_pin:
            options.setdefault('pinterest_description', 'Alaska put AI on the Anchorage borough agenda. '
                                                        'The vote is next week.')
        return {'repository': repo, 'edition_id': '2026-12-01', 'user': user, 'platform': platform,
                'placement': 'feed', 'segment_index': 0, 'media_type': kind, 'media': media,
                'title': title, 'options': dict(options)}

    def test_every_new_platform_builds_for_every_route(self):
        for platform in rest.NEW_PLATFORMS:
            for repo, user, routine in self.routes():
                with self.subTest(platform=platform, repo=repo):
                    # Fixed late Alaska evening, so every Alaska route schedules for the next day.
                    late = datetime(2026, 12, 3, 7, 50, tzinfo=timezone.utc)
                    with patch.object(rest, 'CLOCK', return_value=late):
                        path, fields, media, identity = rest.build(self.post(platform, repo, user, routine))
                    self.assertEqual(fields['platform[]'], platform)
                    self.assertEqual(fields['user'], user)
                    self.assertEqual(identity['platform'], platform)
                    # Threads, Alaska's Bluesky and Alaska's Telegram album carry the site link in a reply.
                    replies = user == 'alaska_ai' and (
                        platform == 'bluesky' or (platform == 'telegram' and routine != 'video'))
                    if platform != 'threads':
                        self.assertEqual('first_comment' in fields, replies)
                    self.assertEqual(path, '/upload' if routine == 'video' else '/upload_photos')
                    if user == 'alaska_ai':
                        self.assertTrue(fields['scheduled_date'].endswith('Z'))
                        self.assertNotIn('async_upload', fields)
                    else:
                        self.assertIs(fields['async_upload'], True)

    def test_no_comment_is_ever_sent(self):
        for platform in rest.NEW_PLATFORMS:
            if platform == 'threads':
                continue  # Threads carries the signup link in a reply, see test_signup_link_rides_in_the_reply
            for repo, user, routine in self.routes():
                if user == 'alaska_ai' and platform in ('bluesky', 'telegram'):
                    continue  # Alaska's own replies, see test_bluesky_reply_carries_the_site_link
                _, fields, _, _ = rest.build(self.post(platform, repo, user, routine, first_comment='More at the site.'))
                self.assertNotIn('first_comment', fields)

    def alaska_routes(self):
        return [route for route in self.routes() if route[1] == 'alaska_ai']

    def test_alaska_pinterest_video_is_the_music_free_cut(self):
        # Pinterest muted a pin over its CC BY music bed (owner, December 3rd, 2026). Every other
        # platform keeps the track; Alaska Pinterest video must be the music-free cut.
        for repo, user, routine in self.alaska_routes():
            for media in (self.film, self.pinterest_film + self.film):
                with self.subTest(repo=repo), self.assertRaises(ValueError):
                    m = self.post('pinterest', repo, user, routine, media=media)
                    m['media_type'] = 'video'
                    rest.build(m)
            for platform in ('threads', 'bluesky', 'telegram'):
                if routine == 'video':
                    rest.build(self.post(platform, repo, user, routine))

    def test_bluesky_reply_carries_the_site_link(self):
        for repo, user, routine in self.alaska_routes():
            _, fields, _, _ = rest.build(self.post('bluesky', repo, user, routine))
            self.assertEqual(fields['first_comment'], rest.SUBSCRIBE_CTA % 'bs')
            self.assertEqual(fields['bluesky_langs'], 'en')
            own = 'The full Alaska record for this edition https://alaskaaihq.com/archive/2026-12-01/'
            _, fields, _, _ = rest.build(self.post('bluesky', repo, user, routine, first_comment=own))
            self.assertEqual(fields['first_comment'], own)
            for bad in ('More at the site.', 'Read it https://example.org/ now',
                        'Two links https://alaskaaihq.com/ https://alaskaaihq.com/subscribe/',
                        'The record: https://alaskaaihq.com/', 'Read it #AlaskaAI https://alaskaaihq.com/',
                        'a' * 280 + ' https://alaskaaihq.com/'):
                with self.subTest(bad=bad), self.assertRaises(ValueError):
                    rest.build(self.post('bluesky', repo, user, routine, first_comment=bad))
            for option in ('bluesky_langs', 'bluesky_first_comment', 'bluesky_link_url'):
                with self.subTest(option=option), self.assertRaises(ValueError):
                    rest.build(self.post('bluesky', repo, user, routine, **{option: 'en'}))

    def test_telegram_headline_button_and_reply(self):
        for repo, user, routine in self.alaska_routes():
            title = 'Anchorage put AI on the borough agenda.\nThe vote is December 9th.'
            _, fields, _, _ = rest.build(self.post('telegram', repo, user, routine, title=title))
            self.assertEqual(fields['title'], title)
            self.assertEqual(fields['telegram_title'],
                             '<b>Anchorage put AI on the borough agenda.</b>\nThe vote is December 9th.')
            self.assertEqual(fields['telegram_parse_mode'], 'HTML')
            if routine == 'video':
                markup = json.loads(fields['telegram_reply_markup'])
                self.assertEqual(markup, {'inline_keyboard': [[{'text': 'Get free deadline alerts',
                                                                 'url': 'https://alaskaaihq.com/subscribe/?c=tg'}]]})
                self.assertNotIn('first_comment', fields)
                with self.assertRaises(ValueError):
                    rest.build(self.post('telegram', repo, user, routine,
                                         first_comment='Alerts https://alaskaaihq.com/subscribe/'))
            else:
                self.assertEqual(fields['first_comment'], rest.SUBSCRIBE_CTA % 'tg')
                self.assertIs(fields['telegram_first_comment_as_reply'], True)
                self.assertNotIn('telegram_reply_markup', fields)
            for bad in ('AI and <b>Anchorage</b>', 'Anchorage & Juneau', 'A > B'):
                with self.subTest(bad=bad), self.assertRaises(ValueError):
                    rest.build(self.post('telegram', repo, user, routine, title=bad))
            for option in ('telegram_reply_markup', 'telegram_title', 'telegram_first_comment_as_reply'):
                with self.subTest(option=option), self.assertRaises(ValueError):
                    rest.build(self.post('telegram', repo, user, routine, **{option: 'x'}))

    def test_pinterest_links_to_the_matching_page(self):
        repo, user, routine = 'Talonsturgill/alaska-ai-weekly', 'alaska_ai', 'video'
        # No feed record yet: the films page.
        self.assertEqual(rest.build(self.post('pinterest', repo, user, routine))[1]['pinterest_link'],
                         'https://alaskaaihq.com/videos/')
        # Today's film went out with its own watch page: the pin opens it (owner, December 6th, 2026).
        self.write_record(id='2026-12-01-what-reaches-the-soldier', date='2026-12-01', pushed=True,
                          watch_page='watch/2026-12-01-what-reaches-the-soldier/', topic='defense-and-federal',
                          subject=None)
        _, fields, _, _ = rest.build(self.post('pinterest', repo, user, routine))
        self.assertEqual(fields['pinterest_link'], 'https://alaskaaihq.com/watch/2026-12-01-what-reaches-the-soldier/')
        _, fields, _, _ = rest.build(self.post('pinterest', repo, user, routine, pinterest_link='https://alaskaaihq.com/'))
        self.assertEqual(fields['pinterest_link'], 'https://alaskaaihq.com/watch/2026-12-01-what-reaches-the-soldier/')
        with self.assertRaises(ValueError):
            rest.build(self.post('pinterest', repo, user, routine, pinterest_link='https://alaskaaihq.com/videos/'))
        # The feed went out but its page did not: the film's topic page, never the home page.
        self.write_record(id='dispatch-2026-12-01', date='2026-12-01', pushed=True, watch_page=None,
                          topic='power-and-the-grid', subject='power')
        self.assertEqual(rest.build(self.post('pinterest', repo, user, routine))[1]['pinterest_link'],
                         'https://alaskaaihq.com/topics/power-and-the-grid/')
        # Yesterday's record, an unpushed one, a bad slug or a made-up topic never routes a pin.
        for record in ({'id': 'dispatch-2026-11-30', 'date': '2026-11-30', 'pushed': True,
                        'watch_page': 'watch/dispatch-2026-11-30/'},
                       {'id': 'dispatch-2026-12-01', 'date': '2026-12-01', 'pushed': False,
                        'watch_page': 'watch/dispatch-2026-12-01/'},
                       {'id': '../evil', 'date': '2026-12-01', 'pushed': True, 'watch_page': 'watch/../evil/'},
                       {'id': 'x', 'date': '2026-12-01', 'pushed': True, 'watch_page': 'watch/y/', 'topic': 'evil'}):
            self.write_record(**record)
            with self.subTest(record=record):
                self.assertEqual(rest.build(self.post('pinterest', repo, user, routine))[1]['pinterest_link'],
                                 'https://alaskaaihq.com/videos/')
        self.record.write_text('not json')
        self.assertEqual(rest.build(self.post('pinterest', repo, user, routine))[1]['pinterest_link'],
                         'https://alaskaaihq.com/videos/')
        # The deck repository's routes keep their pages in this copy of the helper.
        page = rest.ARCHIVE_ROOT / '2026-12-01' / 'index.html'
        page.parent.mkdir(parents=True)
        page.write_text('<html></html>')
        m = self.post('pinterest', 'Talonsturgill/alaskaaicarousels', user, 'carousel')
        self.assertEqual(rest.build(m)[1]['pinterest_link'], 'https://alaskaaihq.com/archive/2026-12-01/')

    def test_film_pin_board_by_subject(self):
        repo, user, routine = 'Talonsturgill/alaska-ai-weekly', 'alaska_ai', 'video'
        for subject, board in (('science', '257760847362354037'), ('government', '257760847362354039'),
                               ('power', '257760847362354036'), (None, '987654321098765432'),
                               ('made-up', '987654321098765432')):
            self.write_record(id='dispatch-2026-12-01', date='2026-12-01', pushed=True,
                              watch_page='watch/dispatch-2026-12-01/', subject=subject)
            with self.subTest(subject=subject):
                self.assertEqual(rest.build(self.post('pinterest', repo, user, routine))[1]['pinterest_board_id'], board)
                m = self.post('pinterest', repo, user, routine, pinterest_board_id='257760847362354035')
                if board != '257760847362354035':
                    with self.assertRaises(ValueError):
                        rest.build(m)
        self.write_record(id='dispatch-2026-12-01', date='2026-12-01', pushed=True, subject='science')
        for boards in ({'boards': [b for b in self.boards['boards'] if 'Science' not in b['name']]},
                       {'boards': self.boards['boards'] + [{'id': '9', 'name': 'Alaska Science and Ocean Tech'}]}):
            self.assertEqual(rest.build(self.post('pinterest', repo, user, routine), boards)[1]['pinterest_board_id'],
                             '987654321098765432')
        for boards in ({'boards': []}, {'error': 'x'}):
            with self.assertRaises(ValueError):
                rest.build(self.post('pinterest', repo, user, routine), boards)

    def test_film_pin_title_and_description(self):
        repo, user, routine = 'Talonsturgill/alaska-ai-weekly', 'alaska_ai', 'video'

        def pin(title='Alaska Army robot mules for Arctic cargo', **options):
            return self.post('pinterest', repo, user, routine, title=title, keep_title=True, **options)
        rest.build(pin())
        rest.build(pin('Alaska earthquake AI finds the quakes people missed'))
        for title in ('Army robot mules in Alaska', 'Alaska AI', 'Will Alaska get robot mules?',
                      'Alaska robot mules #AlaskaAI for cargo'):
            with self.subTest(title=title), self.assertRaises(ValueError):
                rest.build(pin(title))
        for description in ('Alaska has one sentence only.', 'No state name here. Just two sentences.',
                            'Alaska and Alaska and Alaska. Three times.', 'Alaska robots. More #AI.'):
            with self.subTest(description=description), self.assertRaises(ValueError):
                rest.build(pin(pinterest_description=description))
        m = pin()
        del m['options']['pinterest_description']
        with self.assertRaises(ValueError):
            rest.build(m)

    def test_upload_reads_the_live_board_list(self):
        calls = []

        def send(path, *args):
            calls.append(path)
            return 200, {'success': True, 'boards': self.boards['boards']}
        repo = 'Talonsturgill/alaska-ai-weekly'
        result = rest.upload(self.post('pinterest', repo, 'alaska_ai', 'video'), self.dir.name, True, send=send)
        self.assertEqual(calls, ['/uploadposts/pinterest/boards?profile=alaska_ai'])
        self.assertEqual(result['state'], 'DRY_RUN')
        calls.clear()
        rest.upload(self.post('threads', repo, 'alaska_ai', 'video'), self.dir.name, True, send=send)
        self.assertEqual(calls, [])
        with self.assertRaises(ValueError):
            rest.upload(self.post('pinterest', repo, 'alaska_ai', 'video'), self.dir.name, True,
                        send=lambda path, *a: (500, {}))

    def test_copy_rules_on_every_new_platform(self):
        bad = ['Read it at alaskaaihq.com today',
               'Read it at https://example.org now',
               'A big day — for Anchorage',
               'A big day – for Anchorage',
               'Three things; all new',
               'The verdict: yes',
               'A new pattern in Juneau',
               'The patterns in Juneau',
               "It's not a pilot, it's a rollout",
               'The gap in the plan',
               'Why it matters to Nome',
               'The borough cannot wait',
               'The vote was on August 10 in Juneau',
               'The vote was on 10 August in Juneau',
               'The vote was on August 10th, 2026 in Juneau',
               'Tagged @[Alaska](urn:li:organization:1) today',
               'Grid news #AI #Alaska',
               '   ']
        for platform in rest.NEW_PLATFORMS:
            for repo, user, routine in self.routes():
                for title in bad:
                    with self.subTest(platform=platform, title=title), self.assertRaises(ValueError):
                        rest.build(self.post(platform, repo, user, routine, title=title))

    def test_good_copy_passes(self):
        for platform in rest.NEW_PLATFORMS:
            for repo, user, routine in self.routes():
                # Threads tags topics, never in text, and an Alaska pin carries no hashtag at all.
                tag = '' if platform == 'threads' or (platform == 'pinterest' and user == 'alaska_ai') else ' #AlaskaAI'
                rest.build(self.post(platform, repo, user, routine,
                                     title="The vote is August 10th and it can't slip" + tag))
                rest.build(self.post(platform, repo, user, routine,
                                     title='The last vote was August 10th, 2025 in Juneau'))

    def test_text_length_limits(self):
        for platform, limit in (('threads', 500), ('bluesky', 300), ('pinterest', 100),
                                ('telegram', 1024), ('discord', 2000)):
            for repo, user, routine in self.routes():
                with self.subTest(platform=platform):
                    rest.build(self.post(platform, repo, user, routine, title='9' + 'a' * (limit - 1)))
                    with self.assertRaises(ValueError):
                        rest.build(self.post(platform, repo, user, routine, title='9' + 'a' * limit))

    def test_telegram_counts_utf16_units(self):
        self.assertEqual(rest.copy_length('\U0001F916', 'utf16'), 2)
        self.assertEqual(rest.copy_length('\U0001F916', 'chars'), 1)
        for repo, user, routine in self.routes():
            rest.build(self.post('telegram', repo, user, routine, title='a' * 1022 + '\U0001F916'))
            with self.assertRaises(ValueError):
                rest.build(self.post('telegram', repo, user, routine, title='a' * 1023 + '\U0001F916'))

    def test_options_stay_on_their_platform(self):
        moves = {'threads': {'threads_topic_tag': 'Alaska AI'}, 'bluesky': {'bluesky_tags': 'AlaskaAI'},
                 'pinterest': {'pinterest_description': 'A plain description'},
                 'telegram': {'telegram_disable_notification': True},
                 'discord': {'discord_alt_text': 'The cover slide'}}
        for repo, user, routine in self.routes():
            for source, options in moves.items():
                for platform in (*rest.NEW_PLATFORMS, 'x', 'facebook', 'tiktok'):
                    if platform == source:
                        continue
                    m = self.post(platform, repo, user, routine, **options)
                    if platform == 'facebook':
                        m['options']['facebook_page_id'] = '2003130316607965' if user == 'alaska_ai' else '113073681274871'
                    with self.subTest(source=source, platform=platform), self.assertRaises(ValueError):
                        rest.build(m)

    def test_overrides_and_unknown_options_refused(self):
        for platform in rest.NEW_PLATFORMS:
            for repo, user, routine in self.routes():
                for key, value in ((platform + '_title', 'Other text'), ('description', 'Other text'),
                                   ('threads_reply_to_id', '1'), ('telegram_parse_mode', 'HTML'),
                                   ('bluesky_thread_overflow', True), ('is_ai_generated', True)):
                    m = self.post(platform, repo, user, routine)
                    m['options'][key] = value
                    with self.subTest(platform=platform, key=key), self.assertRaises(ValueError):
                        rest.build(m)

    def test_no_story_on_new_platforms(self):
        for platform in rest.NEW_PLATFORMS:
            for repo, user, routine in self.routes():
                m = self.post(platform, repo, user, routine)
                m['placement'] = 'story'
                with self.assertRaises(ValueError):
                    rest.build(m)

    def test_pinterest_board_link_and_description(self):
        for repo, user, routine in self.routes():
            description = ('Alaska put AI on the Anchorage borough agenda. The vote is next week.'
                           if user == 'alaska_ai' else 'Anchorage put AI on the borough agenda.')
            _, fields, _, _ = rest.build(self.post('pinterest', repo, user, routine,
                                                   pinterest_description=description))
            if user != 'alaska_ai':
                self.assertEqual(fields['pinterest_link'], 'https://alaskaaihq.com/')
            self.assertEqual(fields['pinterest_board_id'], '987654321098765432')
            for board in ('', 'board-name', None):
                m = self.post('pinterest', repo, user, routine)
                if board is None:
                    del m['options']['pinterest_board_id']
                else:
                    m['options']['pinterest_board_id'] = board
                with self.assertRaises(ValueError):
                    rest.build(m)
            for options in ({'pinterest_link': 'https://example.org/'},
                            {'pinterest_description': 'b' * 501},
                            {'pinterest_description': 'Read it: now'}):
                with self.assertRaises(ValueError, msg=options):
                    rest.build(self.post('pinterest', repo, user, routine, **options))
            rest.build(self.post('pinterest', repo, user, routine, pinterest_link='https://alaskaaihq.com/'))

    def test_pinterest_images(self):
        for repo, user, routine in self.routes():
            if routine == 'video':
                continue
            media = self.pins if user == 'alaska_ai' else self.slides
            with self.assertRaises(ValueError):
                rest.build(self.post('pinterest', repo, user, routine, media=media + self.slides[:1]))
            rest.build(self.post('pinterest', repo, user, routine, media=media[:1]))
            self.size.side_effect = [(1000, 1500), (1000, 1000)] if user == 'alaska_ai' else [(1080, 1350), (1080, 1080)]
            with self.assertRaises(ValueError):
                rest.build(self.post('pinterest', repo, user, routine, media=media[:2]))
            self.size.side_effect, self.auto_size = None, False
            for box in ((2160, 2700), (500, 1000), (1080, 800)) + (((1080, 1350),) if user == 'alaska_ai' else ()):
                self.size.return_value = box
                with self.assertRaises(ValueError, msg=box):
                    rest.build(self.post('pinterest', repo, user, routine, media=media[:2]))
            self.size.return_value = (1080, 1350)
            self.auto_size = True
            if user == 'alaska_ai':  # the designed cover leads, never a slide on a blur
                with self.assertRaises(ValueError):
                    rest.build(self.post('pinterest', repo, user, routine, media=self.pins[1:]))

    def test_bluesky_gallery_and_alt_text(self):
        for repo, user, routine in self.routes():
            if routine == 'video':
                continue
            _, fields, _, _ = rest.build(self.post('bluesky', repo, user, routine))
            self.assertIs(fields['bluesky_gallery'], True)
            _, fields, _, _ = rest.build(self.post('bluesky', repo, user, routine, media=self.slides[:4]))
            self.assertNotIn('bluesky_gallery', fields)
            with self.assertRaises(ValueError):
                rest.build(self.post('bluesky', repo, user, routine, bluesky_gallery=False))
            extra = self.slides + self.big('slide-11.jpg', 0.001)
            with self.assertRaises(ValueError):
                rest.build(self.post('bluesky', repo, user, routine, media=extra))
            rest.build(self.post('bluesky', repo, user, routine, media=self.slides[:2],
                                 bluesky_alt_text='The cover slide||The second slide'))
            for alt in ('One||Two||Three', 'One||', 'x' * 1001, 'Slide one: the vote'):
                with self.assertRaises(ValueError, msg=alt):
                    rest.build(self.post('bluesky', repo, user, routine, media=self.slides[:2], bluesky_alt_text=alt))
            for tags in ('AlaskaAI,Anchorage', '#AlaskaAI'):
                rest.build(self.post('bluesky', repo, user, routine, bluesky_tags=tags))
            for tags in ('Alaska AI', ','.join('t%d' % n for n in range(9)), 'a' * 65):
                with self.assertRaises(ValueError, msg=tags):
                    rest.build(self.post('bluesky', repo, user, routine, bluesky_tags=tags))

    def test_threads_options(self):
        for repo, user, routine in self.routes():
            rest.build(self.post('threads', repo, user, routine, threads_is_made_with_ai=False))
            for options in ({'threads_topic_tag': 'alaskaaihq.com'}, {'threads_topic_tag': 'AI & Alaska'},
                            {'threads_topic_tag': 'Alaska AI'},
                            {'threads_topic_tag': 'x' * 51}, {'threads_is_made_with_ai': 'yes'}):
                with self.assertRaises(ValueError, msg=options):
                    rest.build(self.post('threads', repo, user, routine, **options))
            m = self.post('threads', repo, user, routine, threads_alt_text='The film opens on the borough assembly')
            if routine == 'video':
                rest.build(m)
            else:
                with self.assertRaises(ValueError):
                    rest.build(m)

    def test_image_counts_types_and_sizes(self):
        for repo, user, routine in self.routes():
            if routine == 'video':
                continue
            webp = Path(self.dir.name) / 'slide.webp'
            webp.write_bytes(b'webp')
            with self.assertRaises(ValueError):
                rest.build(self.post('threads', repo, user, routine,
                                     media=[{'path': str(webp), 'sha256': rest.file_hash(webp)}]))
            with self.assertRaises(ValueError):
                rest.build(self.post('threads', repo, user, routine, media=self.big('huge.jpg', 8.1)))
            with self.assertRaises(ValueError):
                rest.build(self.post('telegram', repo, user, routine, media=self.slides + self.big('s11.jpg', 0.001)))
            with self.assertRaises(ValueError):
                rest.build(self.post('discord', repo, user, routine,
                                     media=self.big('a.jpg', 6) + self.big('b.jpg', 5)))
            rest.build(self.post('discord', repo, user, routine, media=self.big('c.jpg', 4) + self.big('d.jpg', 4),
                                 discord_alt_text='The cover slide|The second slide'))

    def test_video_limits(self):
        for repo, user, routine in self.routes():
            if routine != 'video':
                continue
            for platform, too_long in (('threads', 301), ('bluesky', 601), ('pinterest', 901)):
                self.seconds.return_value = too_long
                with self.assertRaises(ValueError, msg=platform):
                    rest.build(self.post(platform, repo, user, routine))
            self.seconds.return_value = 3.5
            with self.assertRaises(ValueError):
                rest.build(self.post('pinterest', repo, user, routine))
            self.seconds.return_value = 140.0
            for platform in rest.NEW_PLATFORMS:
                rest.build(self.post(platform, repo, user, routine))
            with self.assertRaises(ValueError):
                rest.build(self.post('discord', repo, user, routine, media=self.big('film-11.mp4', 10.5)))
            rest.build(self.post('telegram', repo, user, routine, media=self.big('film-49.mp4', 49)))
            with self.assertRaises(ValueError):
                rest.build(self.post('telegram', repo, user, routine, media=self.big('film-51.mp4', 51)))
            mkv = Path(self.dir.name) / 'film.mkv'
            mkv.write_bytes(b'mkv')
            with self.assertRaises(ValueError):
                rest.build(self.post('threads', repo, user, routine,
                                     media=[{'path': str(mkv), 'sha256': rest.file_hash(mkv)}]))
            with patch.object(rest, 'media_seconds', side_effect=ValueError('Threads video duration could not be probed')):
                with self.assertRaises(ValueError):
                    rest.build(self.post('threads', repo, user, routine))

    def test_receipts_keep_new_platform_permalinks(self):
        for url in ('https://www.threads.com/@alaskaaihq/post/DAbc', 'https://bsky.app/profile/alaskaaihq.com/post/3k',
                    'https://www.pinterest.com/pin/123456/', 'https://t.me/alaskaai/42',
                    'https://discord.com/channels/1/2/3'):
            info = {'state': 'ACCEPTED', 'response': {'results': {'any': {'platform_post_id': '42', 'post_url': url}}}}
            self.assertEqual(rest.compact_receipt(info)['post_url'], url)


    # Threads: the brand topic tag, no hashtag or link in the post, the signup link in a reply.
    def test_brand_topic_tag_is_fixed(self):
        for repo, user, routine in self.routes():
            _, fields, _, _ = rest.build(self.post('threads', repo, user, routine))
            tag = 'Alaska' if user == 'alaska_ai' else 'Texas'
            self.assertEqual(fields['threads_topic_tag'], tag)
            rest.build(self.post('threads', repo, user, routine, threads_topic_tag=tag))
            other = 'Texas' if tag == 'Alaska' else 'Alaska'
            with self.assertRaises(ValueError):
                rest.build(self.post('threads', repo, user, routine, threads_topic_tag=other))

    def test_no_hashtag_in_threads_text(self):
        for repo, user, routine in self.routes():
            with self.assertRaises(ValueError):
                rest.build(self.post('threads', repo, user, routine, title='3 Anchorage seats put AI on the agenda #AlaskaAI'))
            rest.build(self.post('bluesky', repo, user, routine, title='3 Anchorage seats put AI on the agenda #AlaskaAI'))

    def test_signup_link_rides_in_the_reply(self):
        for repo, user, routine in self.routes():
            _, fields, _, _ = rest.build(self.post('threads', repo, user, routine))
            if user == 'alaska_ai':
                self.assertEqual(fields['first_comment'], rest.SUBSCRIBE_CTA % 'th')
                self.assertNotIn('http', fields['title'])
                good = 'Track every Alaska AI decision https://alaskaaihq.com/decisions/'
                bad = ('More at https://example.org/', 'Two links https://alaskaaihq.com/ https://alaskaaihq.com/a/',
                       'No link here', 'Read it: https://alaskaaihq.com/', 'Why it matters https://alaskaaihq.com/')
            else:
                self.assertNotIn('first_comment', fields)
                good = 'Read the full record https://texasaidocket.com/'
                bad = ('More at https://alaskaaihq.com/', 'Read it: https://texasaidocket.com/')
            _, fields, _, _ = rest.build(self.post('threads', repo, user, routine, first_comment=good))
            self.assertEqual(fields['first_comment'], good)
            for reply in bad:
                with self.subTest(reply=reply), self.assertRaises(ValueError):
                    rest.build(self.post('threads', repo, user, routine, first_comment=reply))


class ConnectedTests(unittest.TestCase):
    """The read-only check that gates the new platforms. Unclear means not connected."""

    def users(self, accounts, **profile):
        return {'success': True, 'profiles': [{'username': 'other', 'social_accounts': {p: {'handle': 'x'} for p in rest.NEW_PLATFORMS}},
                                              {'username': 'alaska_ai', 'social_accounts': accounts, **profile}]}

    def test_connected_and_not_connected_shapes(self):
        accounts = {'threads': {'handle': 'alaskaaihq'}, 'bluesky': '', 'pinterest': None,
                    'telegram': 'bot-connection-key', 'discord': {'handle': 'hook', 'reauth_required': True}}
        status = rest.new_platform_status(self.users(accounts), 'alaska_ai')
        self.assertEqual(status['threads'], {'state': 'CONNECTED'})
        self.assertEqual(status['telegram'], {'state': 'CONNECTED'})
        for platform in ('bluesky', 'pinterest', 'discord'):
            self.assertEqual(status[platform]['state'], 'NOT_CONNECTED', platform)
        status = rest.new_platform_status(self.users({}), 'alaska_ai')
        self.assertTrue(all(v['state'] == 'NOT_CONNECTED' for v in status.values()))
        status = rest.new_platform_status(self.users({'threads': {'handle': 'a'}}, reauth_required=True), 'alaska_ai')
        self.assertEqual(status['threads']['state'], 'NOT_CONNECTED')
        for broken in (None, {}, {'profiles': 'x'}, {'profiles': [{'username': 'alaska_ai'}] * 2}):
            status = rest.new_platform_status(broken, 'alaska_ai')
            self.assertTrue(all(v['state'] == 'NOT_CONNECTED' for v in status.values()))

    def test_pinterest_board_pick(self):
        users = self.users({'pinterest': {'handle': 'alaskaaihq'}})
        cases = [({'boards': [{'id': '11', 'name': 'Recipes'}, {'id': '22', 'name': 'Alaska.AI'}]}, '22'),
                 ({'boards': [{'id': '33', 'name': 'Alaska AI Daily'}, {'id': '44', 'name': 'Other'}]}, '33'),
                 ({'boards': [{'id': '55', 'name': 'Alaska AI'}, {'id': '66', 'name': 'Alaska AI Daily'}]}, '55')]
        for boards, board_id in cases:
            status = rest.new_platform_status(users, 'alaska_ai', boards)
            self.assertEqual(status['pinterest']['state'], 'CONNECTED')
            self.assertEqual(status['pinterest']['board_id'], board_id)
        for boards in (None, {'boards': []}, {'boards': [{'id': '11', 'name': 'Recipes'}]},
                       {'boards': [{'id': '1', 'name': 'Alaska AI'}, {'id': '2', 'name': 'alaska ai'}]},
                       {'boards': [{'id': 'not-a-number', 'name': 'Alaska AI'}]}):
            status = rest.new_platform_status(users, 'alaska_ai', boards)
            self.assertEqual(status['pinterest']['state'], 'NO_BOARD', boards)
            self.assertIn('reason', status['pinterest'])

    def test_connected_check_only_reads(self):
        calls = []

        def send(path, *rest_args):
            calls.append((path, rest_args))
            if path.startswith('/uploadposts/users'):
                return 200, self.users({'pinterest': {'handle': 'a'}, 'threads': {'handle': 'a'}})
            return 200, {'success': True, 'boards': [{'id': '77', 'name': 'Alaska AI'}]}
        status = rest.connected_status('alaska_ai', send=send)
        self.assertEqual([c[0] for c in calls], ['/uploadposts/users', '/uploadposts/pinterest/boards?profile=alaska_ai'])
        self.assertTrue(all(c[1] == () for c in calls))
        self.assertEqual(status['pinterest']['board_id'], '77')
        self.assertEqual(status['pinterest']['subject_boards'], {})
        self.assertEqual(status['threads']['state'], 'CONNECTED')
        status = rest.new_platform_status(
            self.users({'pinterest': {'handle': 'a'}}), 'alaska_ai', {'boards': [
                {'id': '77', 'name': 'Alaska AI'}, {'id': '78', 'name': 'Alaska Data Centers'}]})
        self.assertEqual(status['pinterest']['board_id'], '77')
        self.assertEqual(status['pinterest']['subject_boards'], {'Alaska Data Centers': '78'})
        calls.clear()
        rest.connected_status('alaska_ai', send=lambda path: calls.append(path) or (200, self.users({})))
        self.assertEqual(calls, ['/uploadposts/users'])
        with self.assertRaises(ValueError):
            rest.connected_status('alaska_ai', send=lambda path: (401, {'success': False}))

    def test_boards_route_needs_bound_profile(self):
        rest.read('pinterest-boards', {'profile': 'alaska_ai'}, send=lambda path: (200, {'path': path}))
        for query in ({}, {'profile': 'someone'}, {'user': 'alaska_ai'}):
            with self.assertRaises(ValueError):
                rest.read('pinterest-boards', query, send=lambda *a: self.fail('network'))


class PostingWindowTests(unittest.TestCase):
    """Posting windows (owner, December 2nd, 2026). No provider calls."""
    from datetime import datetime as _dt, timezone as _tz

    def at(self, iso):
        return self._dt.fromisoformat(iso.replace('Z', '+00:00'))

    def setUp(self):
        self.remote = MemoryState()
        mock = patch.object(rest, 'GitState', return_value=self.remote)
        mock.start()
        self.addCleanup(mock.stop)

    def build_at(self, iso, m):
        with patch.object(rest, 'CLOCK', return_value=self.at(iso)):
            return rest.build(m)

    def test_every_platform_and_routine_has_a_window(self):
        import post_windows as pw
        for platform in ('linkedin', 'facebook', 'instagram', 'tiktok', 'youtube', 'x', *rest.NEW_PLATFORMS):
            for routine in pw.ROUTINES:
                self.assertIn('scheduled_date', pw.plan(platform, routine, now=self.at('2026-12-03T07:50:00Z')))

    def test_deck_finished_late_evening_waits_for_next_day_slot(self):
        # 07:50Z Dec 3 is 10:50 PM Dec 2 in Alaska. LinkedIn deck goes Thursday 11:30 AM AKST.
        m = manifest('linkedin', 'document', repo='alaskaaicarousels')
        _, fields, _, identity = self.build_at('2026-12-03T07:50:00Z', m)
        self.assertEqual(fields['scheduled_date'], '2026-12-03T20:30:00Z')
        self.assertNotIn('scheduled_date', identity)

    def test_film_after_midnight_takes_same_day_slots(self):
        # 09:36Z Dec 3 is 12:36 AM Dec 3 in Alaska. X film slot is 9 AM, Instagram noon.
        _, fields, _, _ = self.build_at('2026-12-03T09:36:00Z', manifest('instagram', repo='alaska-ai-weekly'))
        self.assertEqual(fields['scheduled_date'], '2026-12-03T21:00:00Z')
        self.assertNotIn('async_upload', fields)

    def test_weekend_slot_differs_where_evidence_says(self):
        # Saturday Dec 5, 2026. LinkedIn deck weekend slot is 9 AM AKST.
        m = manifest('linkedin', 'document', repo='alaskaaicarousels')
        _, fields, _, _ = self.build_at('2026-12-05T08:00:00Z', m)
        self.assertEqual(fields['scheduled_date'], '2026-12-05T18:00:00Z')

    def test_late_daytime_run_posts_now_not_tomorrow(self):
        # 1 PM AKST Dec 3, after the 9 AM X film slot. Posting now beats colliding with tomorrow's film.
        _, fields, _, _ = self.build_at('2026-12-03T22:00:00Z', manifest('facebook', repo='alaska-ai-weekly'))
        self.assertNotIn('scheduled_date', fields)
        self.assertIs(fields['async_upload'], True)

    def test_quick_evening_run_never_posts_at_night(self):
        # The film routine fires 8:01 PM AKST. Finishing at 8:45 PM, every slot waits for tomorrow.
        import post_windows as pw
        for platform in pw.WINDOWS:
            planned = pw.plan(platform, 'video', now=self.at('2026-12-03T05:45:00Z'))
            self.assertTrue(planned['scheduled_date'] >= '2026-12-03T15:00:00Z', platform)

    def test_story_segments_stay_in_order(self):
        times = []
        for index in range(3):
            m = manifest('instagram', placement='story', repo='alaska-ai-weekly')
            m['segment_index'] = index
            m['options'] = {}
            times.append(self.build_at('2026-12-03T09:36:00Z', m)[1]['scheduled_date'])
        self.assertEqual(times, sorted(times))
        self.assertEqual(len(set(times)), 3)

    def test_news_slots_only_for_the_deck_repo(self):
        m = manifest('instagram', kind='photos', repo='alaskaaicarousels')
        m['slot'] = 'news'
        _, fields, _, _ = self.build_at('2026-12-03T09:36:00Z', m)
        self.assertEqual(fields['scheduled_date'], '2026-12-03T19:00:00Z')
        m['slot'] = 'news_2'
        _, fields, _, _ = self.build_at('2026-12-03T09:36:00Z', m)
        self.assertEqual(fields['scheduled_date'], '2026-12-03T21:30:00Z')
        film = manifest('instagram', repo='alaska-ai-weekly')
        film['slot'] = 'news'
        with self.assertRaises(ValueError):
            rest.build(film)

    def test_texas_is_untouched(self):
        _, fields, _, _ = self.build_at('2026-12-03T07:50:00Z', manifest('facebook'))
        self.assertNotIn('scheduled_date', fields)
        self.assertIs(fields['async_upload'], True)

    def test_manifest_cannot_pick_its_own_time(self):
        m = manifest('instagram', repo='alaska-ai-weekly')
        m['options'] = {'scheduled_date': '2026-12-03T05:00:00Z'}
        with self.assertRaises(ValueError):
            rest.build(m)

    def test_scheduled_receipt_keeps_job_and_time(self):
        with tempfile.TemporaryDirectory() as d:
            with patch.object(rest, 'CLOCK', return_value=self.at('2026-12-03T07:50:00Z')):
                result = rest.upload(manifest('tiktok', repo='alaska-ai-weekly'),
                                     d, send=lambda *a: (202, {'job_id': 'j1', 'request_id': 'r1'}))
            self.assertEqual(result['scheduled_date'], '2026-12-04T00:00:00Z')
            saved = list(self.remote.results.values())[0]
            self.assertEqual(saved['scheduled_date'], '2026-12-04T00:00:00Z')
            self.assertEqual(saved['job_id'], 'j1')

    def test_bluesky_weekend_splits_saturday_and_sunday(self):
        import post_windows as pw
        # Buffer, August 2026: weekday evenings, Saturday 5 PM, Sunday 9 AM (all AKST, UTC-9).
        friday_night = self.at('2026-12-04T07:00:00Z')    # 10 PM Thursday Dec 3 in Alaska
        self.assertEqual(pw.plan('bluesky', 'carousel', now=friday_night)['scheduled_date'], '2026-12-05T05:00:00Z')
        saturday = self.at('2026-12-05T07:00:00Z')        # 10 PM Friday Dec 4
        self.assertEqual(pw.plan('bluesky', 'carousel', now=saturday)['scheduled_date'], '2026-12-06T02:00:00Z')
        sunday = self.at('2026-12-06T07:00:00Z')          # 10 PM Saturday Dec 5
        self.assertEqual(pw.plan('bluesky', 'carousel', now=sunday)['scheduled_date'], '2026-12-06T18:00:00Z')
        self.assertEqual(pw.plan('bluesky', 'video', now=sunday)['scheduled_date'], '2026-12-07T01:00:00Z')
        rows = {(r['platform'], r['routine']): r for r in pw.table()}
        self.assertEqual(rows[('bluesky', 'carousel')]['sunday'], '09:00')
        self.assertEqual(rows[('x', 'video')]['weekend'], '09:00')

    def test_no_window_at_ten_pm_or_later(self):
        import post_windows as pw
        for platform, slots in pw.WINDOWS.items():
            for routine, times in slots.items():
                for hhmm in times:
                    hour, minute = map(int, hhmm.split(':'))
                    late = hour * 60 + minute + (150 if routine == 'news' else 0)
                    self.assertLess(late, 22 * 60, (platform, routine, hhmm))

    def test_daylight_time_shifts_utc(self):
        import post_windows as pw
        # July 1, 2027 is AKDT (UTC-8): the 9 AM X film slot is 17:00Z.
        self.assertEqual(pw.plan('x', 'video', now=self.at('2027-07-01T09:00:00Z'))['scheduled_date'],
                         '2027-07-01T17:00:00Z')



class XSeriesTests(unittest.TestCase):
    """Alaska X series (owner, December 2nd, 2026): several standalone X posts per story."""

    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.addCleanup(self.dir.cleanup)
        path = Path(self.dir.name) / 'slide-03.jpg'
        path.write_bytes(b'slide 3')
        self.slide = [{'path': str(path), 'sha256': rest.file_hash(path)}]
        path = Path(self.dir.name) / 'slide-05.jpg'
        path.write_bytes(b'slide 5')
        self.slide2 = [{'path': str(path), 'sha256': rest.file_hash(path)}]
        film = Path(self.dir.name) / 'film.mp4'
        film.write_bytes(b'film')
        self.film = [{'path': str(film), 'sha256': rest.file_hash(film)}]
        probe = patch.object(rest, 'x_video_seconds', return_value=58.0)
        probe.start()
        self.addCleanup(probe.stop)

    def at(self, iso):
        return datetime.fromisoformat(iso.replace('Z', '+00:00'))

    def m(self, repo, segment, kind, media, title='40 Fairbanks classrooms tested an AI tutor.'):
        return {'repository': 'Talonsturgill/' + repo, 'edition_id': '2026-12-03', 'user': 'alaska_ai',
                'platform': 'x', 'placement': 'feed', 'segment_index': segment, 'media_type': kind,
                'media': media, 'title': title, 'options': {}}

    def build_at(self, iso, manifest):
        with patch.object(rest, 'CLOCK', return_value=self.at(iso)):
            return rest.build(manifest)

    def test_series_posts_schedule_into_their_own_slots(self):
        # 07:50Z Dec 3 is 10:50 PM Dec 2 in Alaska (AKST, UTC-9). Every slot is Thursday Dec 3.
        cases = [('alaska-ai-weekly', 1, 'text', [], '2026-12-03T15:30:00Z', '/upload_text'),
                 ('alaska-ai-weekly', 2, 'text', [], '2026-12-04T01:15:00Z', '/upload_text'),
                 ('alaskaaicarousels', 1, 'photos', self.slide, '2026-12-03T16:45:00Z', '/upload_photos'),
                 ('alaskaaicarousels', 2, 'text', [], '2026-12-03T19:30:00Z', '/upload_text'),
                 ('alaskaaicarousels', 3, 'photos', self.slide2, '2026-12-03T22:30:00Z', '/upload_photos')]
        for repo, segment, kind, media, when, endpoint in cases:
            path, fields, sent, identity = self.build_at('2026-12-03T07:50:00Z', self.m(repo, segment, kind, media))
            self.assertEqual(fields['scheduled_date'], when, (repo, segment))
            self.assertEqual(path, endpoint)
            self.assertEqual(identity['segment_index'], segment)
            self.assertEqual(fields['platform[]'], 'x')
            self.assertNotIn('first_comment', fields)

    def test_text_transport_sends_no_file(self):
        path, fields, media, _ = self.build_at('2026-12-03T07:50:00Z', self.m('alaskaaicarousels', 2, 'text', []))
        self.assertEqual(media, [])
        self.assertIsNone(rest.ENDPOINTS['text'][1])
        completed = subprocess.CompletedProcess([], 0, '{"success": true, "job_id": "j1"}\n202', '')
        with patch.object(rest.subprocess, 'run', return_value=completed) as run:
            code, _ = rest.transport(path, fields, media, None)
        self.assertEqual(code, 202)
        args = run.call_args[0][0]
        self.assertNotIn('--form', args)
        self.assertTrue(args[-1].endswith('/upload_text'))

    def test_series_refuses_wrong_media_wrong_slot_and_other_platforms(self):
        refused = [self.m('alaska-ai-weekly', 1, 'video', self.film),        # film series is text
                   self.m('alaska-ai-weekly', 3, 'text', []),                # no third film slot
                   self.m('alaskaaicarousels', 4, 'text', []),               # no fourth deck slot
                   self.m('alaskaaicarousels', 1, 'text', []),               # slot 1 is a slide
                   self.m('alaskaaicarousels', 1, 'photos', self.slide + self.slide2),  # one image
                   self.m('alaskaaicarousels', 2, 'text', self.slide),       # text has no media
                   self.m('alaskaaicarousels', 0, 'text', []),               # anchor is never text
                   self.m('alaskaaicarousels', 2, 'text', [], 'Read more at alaskaaihq.com today'),
                   self.m('alaskaaicarousels', 2, 'text', [], 'The vote: yes')]
        linked = self.m('alaskaaicarousels', 2, 'text', [])
        linked['platform'] = 'threads'
        refused.append(linked)
        news = self.m('alaskaaicarousels', 2, 'text', [])
        news['slot'] = 'news'
        refused.append(news)
        texas = self.m('alaskaaicarousels', 2, 'text', [])
        texas['repository'], texas['user'] = 'Talonsturgill/TexasAIDocket', 'default'
        refused.append(texas)
        for manifest in refused:
            with self.assertRaises(ValueError, msg=json.dumps({k: manifest[k] for k in ('repository', 'platform', 'segment_index', 'media_type', 'title')})):
                self.build_at('2026-12-03T07:50:00Z', manifest)

    def test_late_daytime_run_skips_a_passed_series_slot(self):
        # 22:00Z Dec 3 is 1 PM Alaska: the 6:30 AM hook has passed, the 4:15 PM post has not.
        with self.assertRaises(ValueError):
            self.build_at('2026-12-03T22:00:00Z', self.m('alaska-ai-weekly', 1, 'text', []))
        _, fields, _, _ = self.build_at('2026-12-03T22:00:00Z', self.m('alaska-ai-weekly', 2, 'text', []))
        self.assertEqual(fields['scheduled_date'], '2026-12-04T01:15:00Z')

    def test_series_receipts_are_separate_deliveries(self):
        identities = set()
        for segment, kind, media in ((1, 'photos', self.slide), (2, 'text', []), (3, 'photos', self.slide2)):
            _, _, _, identity = self.build_at('2026-12-03T07:50:00Z', self.m('alaskaaicarousels', segment, kind, media))
            identities.add(rest.digest(identity))
        self.assertEqual(len(identities), 3)


class XSeriesPlanTests(unittest.TestCase):
    def test_day_stays_under_the_cap_with_headroom(self):
        import x_series as xs
        self.assertLessEqual(sum(xs.PLANNED.values()), xs.DAILY_X_BUDGET - xs.HEADROOM)

    def test_every_alaska_x_slot_is_spaced(self):
        import post_windows as pw
        import x_series as xs
        times = [pw.WINDOWS['x'][r][0] for r in ('video', 'carousel', 'news')]
        times.append((datetime(2026, 1, 1, *map(int, pw.WINDOWS['x']['news'][0].split(':'))) + pw.NEWS_2_DELAY).strftime('%H:%M'))
        times += [hhmm for segs in xs.SERIES.values() for hhmm, _, _ in segs.values()]
        self.assertEqual(pw.WINDOWS['x']['video'][0], pw.WINDOWS['x']['video'][1])
        minutes = sorted(int(t[:2]) * 60 + int(t[3:]) for t in times)
        self.assertEqual(len(minutes), len(set(minutes)))
        for a, b in zip(minutes, minutes[1:]):
            self.assertGreaterEqual(b - a, xs.MIN_GAP.total_seconds() / 60, (a, b))

    def test_check_catches_twins_threads_and_missing_anchor(self):
        import x_series as xs
        base = {'platform': 'x', 'edition_id': 'e', 'media_type': 'text', 'media': [], 'options': {}}
        good = [dict(base, segment_index=0, title='Anchorage School District will pilot an AI tutor in 12 schools this spring.'),
                dict(base, segment_index=1, title='Teachers get the final say on every grade the tutor suggests.'),
                dict(base, segment_index=2, title='Would you want an AI tutor grading your kid\'s homework?')]
        self.assertEqual(xs.check(good), [])
        twin = good + [dict(base, segment_index=3, title='Anchorage School District pilots an AI tutor in 12 schools this spring.')]
        self.assertTrue(xs.check(twin))
        self.assertTrue(xs.check(good[1:]))
        thread = [dict(good[0], options={'x_thread_image_layout': '1,4'})] + good[1:]
        self.assertTrue(xs.check(thread))
        self.assertTrue(xs.check(good + [dict(good[1])]))

class FollowLineTests(unittest.TestCase):
    """No follow line on any Alaska post (owner, December 3rd, 2026). Since December 6th the gate
    refuses one at the dry run, so the writer that made it is fixed, never silently cleaned."""

    def film(self):
        m = manifest('youtube', 'video', repo='alaska-ai-weekly')
        m['title'] = 'An avalanche model built to wait.'
        m['options'] = {'youtube_title': 'Avalanche model for Alaska forecasters',
                        'youtube_description': 'Body.', 'privacyStatus': 'public'}
        return m

    def test_follow_lines_are_refused_on_every_alaska_field(self):
        for line in ('Follow for a new Alaska AI story every day.',
                     'Follow for what moves in Alaska AI every week.',
                     'Follow for every new Alaska agency AI find.',
                     'follow us for daily Alaska AI news',
                     'Follow @alaskaai_ for more.',
                     'Follow along for the next one.',
                     'A new Alaska AI story every day.'):
            for field in ('title', 'youtube_description'):
                with self.subTest(line=line, field=field):
                    m = self.film()
                    target = m if field == 'title' else m['options']
                    target[field] = target[field] + '\n\n' + line
                    with self.assertRaisesRegex(ValueError, 'follow-for line'):
                        rest.build(m)

    def test_ordinary_copy_passes(self):
        for text in ('Follow the money to the borough assembly.\n\nMore below.',
                     'Readers who follow policy will want this.',
                     'The board voted. Follow the money from there.',
                     'Follow-up hearings happen weekly.'):
            m = self.film()
            m['title'] = text
            self.assertEqual(rest.build(m)[1]['title'], text)


class CaptionGateTests(unittest.TestCase):
    """Caption gate (owner, December 6th, 2026): every caption rule is enforced in code before
    the film reaches Upload-Post. A source moves to the LinkedIn first comment, after the
    subscribe ask, and broken copy is refused before anything is sent."""

    def test_film_source_moves_to_the_linkedin_first_comment_after_the_ask(self):
        m = manifest('linkedin', repo='alaska-ai-weekly')
        m['title'] = FULL_POST + '\n\nSource. Alaska Department of Labor, Trends, December 2026'
        fields = rest.build(m)[1]
        self.assertNotIn('Source', fields['title'])
        self.assertTrue(fields['first_comment'].startswith(rest.SUBSCRIBE_CTA % 'li'))
        self.assertIn('Source. Alaska Department of Labor', fields['first_comment'])
        self.assertEqual(rest.build(dict(m, options=dict(m['options'], first_comment=fields['first_comment'])))[1]
                         ['first_comment'], fields['first_comment'])

    def test_film_source_moves_to_the_facebook_first_comment_after_the_ask(self):
        m = manifest('facebook', repo='alaska-ai-weekly')
        m['title'] = FULL_POST + '\n\nSource. Alston & Bird, December 1, 2026'
        fields = rest.build(m)[1]
        self.assertNotIn('Alston', fields['title'])
        self.assertTrue(fields['first_comment'].startswith(rest.SUBSCRIBE_CTA % 'fb'))
        self.assertTrue(fields['first_comment'].endswith('Source. Alston & Bird, December 1, 2026'))

    def test_thin_or_broken_film_copy_is_refused(self):
        for title, reason in (('A one-line headline', 'full post needs 400'),
                              (FULL_POST + ' It costs more; much more.', 'semicolon'),
                              (FULL_POST + ' It costs more \u2014 much more.', 'dash'),
                              ('Would you trust it? ' + FULL_POST, 'question hook')):
            m = manifest('linkedin', repo='alaska-ai-weekly')
            m['title'] = title
            with self.subTest(reason=reason), self.assertRaisesRegex(ValueError, reason):
                rest.build(m)

    def test_gate_and_audit_self_tests(self):
        import caption_gate, caption_audit
        caption_gate.self_test()
        caption_audit.self_test()


class NumberFirstTests(unittest.TestCase):
    """Number first, short Instagram and no brand claims for the film (owner, December 6th and 7th,
    2026, from the view scorecard: number openers 1.40, statements 0.34, questions 0.30, short
    Instagram 6.68 against 0.54 for long). The same rules alaskaaicarousels holds its decks to,
    in the same scripts/caption_gate.py. Every Alaska film post on Facebook, Instagram, TikTok, X,
    Threads, LinkedIn and Bluesky opens with a hard number. Pinterest stays keyword first, and
    YouTube and Telegram keep their own shape."""

    REPO = 'Talonsturgill/alaska-ai-weekly'
    post = NewPlatformTests.post
    pin_size = NewPlatformTests.pin_size
    auto_size = True

    def setUp(self):
        NewPlatformTests.setUp(self)
        probe = patch.object(rest, 'x_video_seconds', return_value=58.0)
        probe.start()
        self.addCleanup(probe.stop)

    def publish(self, platform, title, **options):
        """Build today's film for one platform with this caption."""
        if platform in ('facebook', 'linkedin', 'instagram', 'youtube'):
            m = manifest(platform, 'video', repo='alaska-ai-weekly')
            if platform == 'youtube':
                m['options']['youtube_description'] = title
            else:
                m['title'] = title
            m['options'].update(options)
            return rest.build(m)
        return rest.build(self.post(platform, self.REPO, 'alaska_ai', 'video', title=title,
                                    keep_title=True, **options))

    def opening(self, platform, first):
        """A caption of the right size for the platform, opening with first."""
        if platform in ('facebook', 'linkedin'):
            return first + ' ' + FULL_POST
        return first + ' The borough has no data center rules yet.'

    def test_every_number_platform_refuses_a_film_caption_with_no_number(self):
        import caption_gate
        for platform in sorted(caption_gate.NUMBER_FIRST):
            with self.subTest(platform=platform):
                with self.assertRaisesRegex(ValueError, 'does not open with a hard number'):
                    self.publish(platform, self.opening(platform, 'Mat-Su has the data center land.'))
                self.publish(platform, self.opening(platform, 'Mat-Su has 6,800 acres of data center land.'))

    def test_every_kind_of_hard_number_counts(self):
        for first in ('$54 million a year for LNG room at Nikiski.', 'Nine governors back a pause.',
                      'About 45 percent of the pipeline could stall.', 'On Nov. 10 the state handed over land.',
                      'A magnitude 7.4 hit the Aleutians.', 'Seventy-seven thousand trips need approval.',
                      'December 7th is when the new board sits.', 'The 715-acre site already has a lease.'):
            with self.subTest(first=first):
                self.publish('x', first + ' The borough has no rules yet.')

    def test_question_openers_are_refused(self):
        for first in ('Would you trust AI on the Slope? 6,800 acres say it is coming.',
                      'How 3 utilities plan to buy LNG.'):
            for platform in ('x', 'threads', 'facebook', 'tiktok'):
                with self.subTest(first=first, platform=platform):
                    with self.assertRaisesRegex(ValueError, 'opens with a question'):
                        self.publish(platform, self.opening(platform, first))

    def test_pinterest_youtube_and_telegram_keep_their_shape(self):
        self.publish('pinterest', 'Alaska AI data center land in Mat-Su')
        self.publish('telegram', 'Mat-Su has the data center land and no rules yet.')
        self.publish('youtube', 'Mat-Su has the data center land and no rules yet. ' * 3)

    def test_instagram_film_caption_is_short(self):
        with self.assertRaisesRegex(ValueError, 'Instagram caption is at most 55'):
            self.publish('instagram', FULL_POST)
        _, fields, _, _ = self.publish('instagram', SHORT_POST + '\n\n#AlaskaAI #MatSu #DataCenters')
        self.assertTrue(fields['title'].startswith('About 6,800 acres'))

    def test_stories_and_texas_are_not_held_to_it(self):
        m = manifest('instagram', 'video', placement='story', repo='alaska-ai-weekly')
        m['title'] = 'Mat-Su data center land'
        rest.build(m)
        rest.build(self.post('x', 'Talonsturgill/TexasAIDispatch', 'default', 'video',
                             title='Texas puts AI on the grid desk.'))

    def test_brand_superlatives_are_refused_and_sourced_ones_pass(self):
        for claim in ('Alaska AI is the most trusted source for this.', 'We are the only newsroom tracking it.',
                      'The best place to follow Alaska AI decisions.'):
            with self.subTest(claim=claim):
                with self.assertRaisesRegex(ValueError, 'unsourced claim about Alaska AI'):
                    self.publish('x', '6,800 acres went to AIDEA. ' + claim)
        self.publish('x', '3 months at sea. Saildrone says its Voyager is the first to cross the Arctic Circle.')
        self.publish('x', '6,800 acres went to AIDEA. Alaska is the only state with no rule.')

    def test_audit_mode_never_holds_old_posts_to_the_new_hook_rules(self):
        import caption_gate
        result = caption_gate.review('x', 'Mat-Su has the data center land.', rewrite=True)
        self.assertTrue(result.ok, result.blocks)
        result = caption_gate.review('instagram', FULL_POST, rewrite=True)
        self.assertTrue(result.ok, result.blocks)


class StoryGuardHookTests(unittest.TestCase):
    """SEVEN DAY STORY RULE (owner, December 7th, 2026): the check runs before the claim, a repeat
    sends nothing, and a dry run never reads history."""

    def alaska(self):
        return manifest('linkedin', repo='alaska-ai-weekly')

    def setUp(self):
        self.calls = []
        self.state = MemoryState()

    def send(self, *args):
        self.calls.append(args)
        return 200, {'success': True, 'request_id': 'guard-test'}

    def test_repeat_raises_before_claim_and_sends_nothing(self):
        def repeat(*args):
            raise RuntimeError('story guard: REPEAT')
        with patch.object(rest, 'STORY_GUARD', repeat), tempfile.TemporaryDirectory() as d:
            with self.assertRaisesRegex(RuntimeError, 'REPEAT'):
                rest.upload(self.alaska(), d, send=self.send, state_store=self.state)
            self.assertEqual(self.calls, [])
            self.assertEqual(self.state.entries, {})
            self.assertEqual(list(Path(d).iterdir()), [])

    def test_clear_posts_and_records_the_verdict(self):
        seen = []
        def clear(manifest, fields, receipt_dir, send):
            seen.append((manifest['user'], receipt_dir))
            return {'verdict': 'clear', 'matches': [], 'reason': 'new'}
        with patch.object(rest, 'STORY_GUARD', clear), tempfile.TemporaryDirectory() as d:
            result = rest.upload(self.alaska(), d, send=self.send, state_store=self.state)
            self.assertEqual(seen, [('alaska_ai', d)])
            self.assertEqual(result['story_guard'], 'clear')
            self.assertEqual(len(self.calls), 1)

    def test_dry_run_never_reads_history(self):
        def boom(*args):
            raise AssertionError('dry run must not call the story guard')
        with patch.object(rest, 'STORY_GUARD', boom), tempfile.TemporaryDirectory() as d:
            self.assertEqual(rest.upload(self.alaska(), d, dry_run=True)['state'], 'DRY_RUN')

    def test_real_check_blocks_yesterdays_story_and_logs_it(self):
        m = self.alaska()
        text = m['title'] if m['title'] != 'Released daily edition' else m['options']['description']
        now = datetime.now(timezone.utc)
        yesterday = (now - timedelta(hours=26)).strftime('%Y-%m-%dT%H:%M:%S')
        history = {'history': [{'profile_username': 'alaska_ai', 'platform': 'facebook', 'success': True,
                                'upload_timestamp': yesterday, 'post_title': text, 'request_id': 'older'}]}
        def send(path, fields=None, *rest_args):
            if fields is None and path.startswith('/uploadposts/history'):
                return 200, history if 'page=1&' in path else {'history': []}
            if fields is None and path == '/uploadposts/schedule':
                return 200, {'scheduled_posts': []}
            self.calls.append(path)
            return 200, {'request_id': 'should-not-happen'}
        with tempfile.TemporaryDirectory() as repo, tempfile.TemporaryDirectory() as d, \
                patch.object(story_guard, 'CACHE', Path(repo) / 'cache.json'), \
                patch.object(rest, 'STORY_GUARD', lambda *a: story_guard.publish_check(*a, repo=Path(repo))):
            with self.assertRaisesRegex(RuntimeError, 'REPEAT'):
                rest.upload(m, d, send=send, state_store=self.state)
            self.assertEqual(self.calls, [])
            logged = json.loads((Path(repo) / 'ledger' / 'story_guard.json').read_text())['log']
            self.assertEqual(logged[-1]['verdict'], 'repeat')
            history['history'][0]['upload_timestamp'] = (now - timedelta(days=8)).strftime('%Y-%m-%dT%H:%M:%S')
            (Path(repo) / 'cache.json').unlink()
            rest.upload(m, d, send=send, state_store=self.state)
            self.assertEqual(len(self.calls), 1)

    def test_texas_and_exempt_editions_are_not_checked(self):
        texas = manifest('linkedin')
        self.assertIsNone(story_guard.publish_check(texas, {}, None, lambda *a: self.fail('read')))
        weekly = dict(self.alaska(), edition_id='2026-12-13-weekly')
        self.assertIsNone(story_guard.publish_check(weekly, {}, None, lambda *a: self.fail('read')))


if __name__ == '__main__':
    unittest.main()
