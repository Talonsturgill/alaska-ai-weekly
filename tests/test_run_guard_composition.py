"""The run stamp learns its composition once the episode is registered (weekly pass 2026-12-30; queue
run-stamp-no-composition). 12-29's stamp had none, so make_cut and render.sh needed Dispatch1229 by hand."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

from scripts import run_guard as guard

REPO = Path(__file__).resolve().parents[1]


class CompositionTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        (self.root / 'out/dispatch').mkdir(parents=True)
        (self.root / 'video-engine/src').mkdir(parents=True)
        self.stamp = self.root / 'out/dispatch/.run_stamp.json'
        self.stamp.write_text(json.dumps({'run_id': '2026-12-29', 'started_at': 1798606992.22, 'extra': [1]}))
        os.utime(self.stamp, (1798606992.22, 1798606992.22))
        self.tsx = self.root / 'video-engine/src/Root.tsx'

    def test_unregistered_episode_refuses_and_writes_nothing(self):
        self.tsx.write_text('<Composition id="Dispatch1228"\n')
        before = self.stamp.read_bytes()
        with self.assertRaises(guard.RunInitError):
            guard.composition(str(self.root))
        self.assertEqual(self.stamp.read_bytes(), before)

    def test_registered_episode_fills_the_stamp_and_keeps_its_clock(self):
        self.tsx.write_text('<Composition id="Dispatch1229"\n      component={Ep1229}\n<Composition id="Dispatch1228"\n')
        self.assertEqual(guard.composition(str(self.root)), 'Dispatch1229')
        data = json.loads(self.stamp.read_text())
        self.assertEqual(data, {'run_id': '2026-12-29', 'started_at': 1798606992.22, 'extra': [1],
                                'composition': 'Dispatch1229'})
        self.assertAlmostEqual(self.stamp.stat().st_mtime, 1798606992.22, places=2)

    def test_a_stamped_composition_is_kept(self):
        self.stamp.write_text(json.dumps({'run_id': '2026-12-29', 'started_at': 1.0, 'composition': 'Short1229'}))
        self.tsx.write_text('<Composition id="Dispatch1229"\n')
        self.assertEqual(guard.composition(str(self.root)), 'Short1229')

    def test_make_cut_still_parses_an_explicit_comp(self):
        env = dict(os.environ, MAKE_CUT_PARSE_ONLY='1')
        p = subprocess.run(['bash', str(REPO / 'scripts/make_cut.sh'), 'Dispatch1229', '--source-only'],
                           capture_output=True, text=True, env=env)
        self.assertEqual(p.stdout.strip(), 'SOURCE_ONLY=1 COMP=Dispatch1229')


if __name__ == '__main__':
    unittest.main()
