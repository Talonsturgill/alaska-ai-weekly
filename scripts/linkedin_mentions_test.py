#!/usr/bin/env python3
"""Offline tests for Alaska AI LinkedIn organization tags. No provider calls."""
import json
from pathlib import Path
import re
import tempfile
import unittest
import linkedin_mentions as lm

ENTRIES = lm.load()
RAIL = '@[Alaska Railroad](urn:li:organization:97969)'
UAA = '@[University of Alaska Anchorage](urn:li:organization:8341)'


class TagTests(unittest.TestCase):
    def tag(self, text, limit=lm.MAX_MENTIONS):
        return lm.tag(text, ENTRIES, limit)[0]

    def test_registry_is_verified_and_safe(self):
        self.assertGreaterEqual(len(ENTRIES), 30)
        for entry in ENTRIES:
            self.assertRegex(entry['urn'], r'^urn:li:organization:[0-9]+$')
            self.assertNotEqual(entry['urn'], 'urn:li:organization:' + lm.OWN_ORGANIZATION)
            self.assertRegex(entry['verified'], r'^\d{4}-\d{2}-\d{2}$')
            self.assertFalse(lm.FORBIDDEN_IN_NAME.search(entry['name']))
            self.assertFalse(re.search(r'pattern', entry['name'], re.I))

    def test_exact_name_tagged_once_at_first_mention(self):
        out = self.tag('The Alaska Railroad voted. The Alaska Railroad waited.')
        self.assertEqual(out, 'The %s voted. The Alaska Railroad waited.' % RAIL)

    def test_alias_becomes_exact_page_name(self):
        out = self.tag('The FAA stop ran four hours.')
        self.assertEqual(lm.visible(out), 'The Federal Aviation Administration stop ran four hours.')

    def test_longest_name_wins_and_shorter_inside_is_never_tagged(self):
        out = self.tag('University of Alaska Anchorage faculty met.')
        self.assertEqual(out, UAA + ' faculty met.')
        out = self.tag('UAA met. Then the University of Alaska regents met.')
        self.assertIn('@[University of Alaska](urn:li:organization:8340) regents', out)

    def test_hashtags_words_and_urls_are_untouched(self):
        for text in ('#AIDEA #AlaskaRailroad', 'FAAs and DNRx', 'pre-FAA rules', 'the faa'):
            self.assertEqual(self.tag(text), text)

    def test_awkward_spots_skipped_for_a_later_natural_one(self):
        self.assertEqual(self.tag("DNR's count"), "DNR's count")
        self.assertEqual(self.tag("Alaska's DNR approved"), "Alaska's DNR approved")
        out = self.tag("By DNR's count it fell. DNR approved it.")
        self.assertEqual(lm.visible(out), "By DNR's count it fell. Alaska Department Of Natural Resources approved it.")
        self.assertEqual(self.tag("Golden Valley Electric Association's lot"),
                         "@[Golden Valley Electric Association](urn:li:organization:91283)'s lot")

    def test_limit_and_existing_mentions(self):
        text = 'FAA, NMFS, UAF, GCI, ASMI, BBNC and NFWF met.'
        out = self.tag(text)
        self.assertEqual(len(lm.MENTION.findall(out)), lm.MAX_MENTIONS)
        self.assertEqual(self.tag(out), out)
        self.assertEqual(self.tag(RAIL + ' and the Alaska Railroad'), RAIL + ' and the Alaska Railroad')

    def test_problems(self):
        self.assertEqual(lm.problems(self.tag('The Alaska Railroad and UAA met.'), ENTRIES), [])
        self.assertTrue(lm.problems('@[Alaska railroad](urn:li:organization:97969)', ENTRIES))
        self.assertTrue(lm.problems('@[A](urn:li:person:1)', ENTRIES))
        self.assertTrue(lm.problems('@[Alaska Railroad](urn:li:organization:97969', ENTRIES))
        self.assertTrue(lm.problems(' '.join([RAIL, RAIL]), ENTRIES))

    def test_registry_refuses_unsafe_entries(self):
        bad = [
            {'name': 'Alaska AI', 'urn': 'urn:li:organization:' + lm.OWN_ORGANIZATION, 'aliases': ['Alaska AI']},
            {'name': 'A person', 'urn': 'urn:li:person:1', 'aliases': ['A person']},
            {'name': 'Bad: name', 'urn': 'urn:li:organization:1', 'aliases': ['Bad name']},
            {'name': 'Short', 'urn': 'urn:li:organization:1', 'aliases': ['UA']},
        ]
        for entry in bad:
            with self.subTest(entry=entry['name']), tempfile.TemporaryDirectory() as d:
                path = Path(d) / 'r.json'
                path.write_text(json.dumps({'organizations': [entry]}))
                with self.assertRaises(ValueError):
                    lm.load(path)

    def test_past_captions_stay_valid(self):
        root = Path(__file__).resolve().parent.parent / 'runs'
        for caption in sorted(root.glob('*/post.txt'))[-30:]:
            text = caption.read_text()
            tagged = lm.tag(text, ENTRIES)[0]
            self.assertEqual(lm.problems(tagged, ENTRIES), [], caption)
            self.assertNotRegex(lm.visible(tagged), r"Resources's|Fisheries's|\)'s|Alaska's Alaska")


if __name__ == '__main__':
    unittest.main()
