"""spoken_contains binds a claim the cut carries, a paraphrased one included (weekly pass 2026-12-28).

7eb2e8b (12-27 run) scoped spoken_contains to claims the cut carries, so eleven backup and post-copy
claims no VO line speaks stop failing, and matched the narration through vo_script.json caption_fixups
(the voice reads "en em ay ee", the token is "nMAE"). The review found one hole: `in_cut`'s spoken test
is an exact sentence match, so a VO that rewords the claim and drops its hedge (c1, 08-06, the case this
check exists for) was skipped. A paraphrase now counts as carried.
"""
import contextlib
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from scripts import claims_contract_check as check

REPO = Path(__file__).resolve().parents[1]
GRANT = {'id': 'c1', 'spoken': 'The borough paid roughly $600,000 for the camera pilot.',
         'on_screen': 'CAMERA PILOT', 'contract': {'spoken_contains': ['roughly']}}


class SpokenScopeTests(unittest.TestCase):
    def run_contract(self, vo, claims, engine='<text>NOTHING HERE</text>', fixups=None):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / 'claims.json').write_text(json.dumps({'claims': claims}))
            (root / 'vo_script.txt').write_text(vo)
            if fixups is not None:
                (root / 'vo_script.json').write_text(json.dumps({'caption_fixups': fixups}))
            (root / 'EpTest.tsx').write_text(engine)
            (root / 'props.json').write_text('{}')
            (root / 'Root.tsx').write_text('')
            argv = ['check', '--claims', str(root / 'claims.json'), '--vo', str(root / 'vo_script.txt'),
                    '--engine', str(root / 'EpTest.tsx'), '--props', str(root / 'props.json')]
            output = io.StringIO()
            with patch('sys.argv', argv), contextlib.redirect_stdout(output), \
                    patch.object(check, 'dynamic_labels', return_value=([], 'test route')):
                status = check.main()
            return status, output.getvalue()

    def test_backup_claim_no_line_speaks_is_a_note(self):
        status, out = self.run_contract('A different story entirely.', [GRANT])
        self.assertEqual(status, 0, out)
        self.assertIn('NOTE c1: spoken_contains not applied', out)

    def test_exact_spoken_line_without_hedge_fails(self):
        claim = dict(GRANT, spoken='The borough paid $600,000 for the camera pilot.')
        status, out = self.run_contract('The borough paid $600,000 for the camera pilot.', [claim])
        self.assertEqual(status, 1, out)

    def test_paraphrase_with_the_figure_dropping_the_hedge_fails(self):
        status, out = self.run_contract('Anchorage spent $600,000 on it.', [GRANT])
        self.assertEqual(status, 1, out)
        self.assertIn("c1: note requires the narration to carry 'roughly'", out)

    def test_paraphrase_in_words_dropping_the_hedge_fails(self):
        claim = dict(GRANT, spoken='The borough paid roughly six hundred thousand dollars for the camera pilot.')
        status, out = self.run_contract('For its camera pilot the borough paid six hundred thousand.', [claim])
        self.assertEqual(status, 1, out)

    def test_paraphrase_that_keeps_the_hedge_passes(self):
        status, out = self.run_contract('Anchorage spent roughly $600,000 on it.', [GRANT])
        self.assertEqual(status, 0, out)

    def test_year_or_small_number_does_not_pull_a_claim_in(self):
        claim = dict(GRANT, spoken='In 2026 about 10 percent of counters disagree.',
                     contract={'spoken_contains': ['about 10 percent']})
        status, out = self.run_contract('In 2026 the board met 10 times.', [claim])
        self.assertEqual(status, 0, out)

    def test_respelled_term_binds_through_caption_fixups(self):
        claim = {'id': 'b26', 'spoken': 'The old score, nMAE, treats overcounting and undercounting the same.',
                 'on_screen': 'NMAE', 'contract': {'must_ship': True, 'spoken_contains': ['nMAE']}}
        status, out = self.run_contract('The old score, en em ay ee, treats both alike.', [claim],
                                        engine='<text>NMAE</text>', fixups={'en em ay ee': 'nMAE'})
        self.assertEqual(status, 0, out)
        status, out = self.run_contract('The old score treats both alike.', [claim],
                                        engine='<text>NMAE</text>', fixups={'en em ay ee': 'nMAE'})
        self.assertEqual(status, 1, out)

    def test_shipped_1227_passes_with_its_backup_notes(self):
        argv = ['check', '--claims', str(REPO / 'runs/2026-12-27/claims.json'),
                '--vo', str(REPO / 'runs/2026-12-27/vo_script.txt'),
                '--engine', str(REPO / 'video-engine/src/Ep1227.tsx'), '--props', '/nonexistent']
        output = io.StringIO()
        with patch('sys.argv', argv), contextlib.redirect_stdout(output):
            status = check.main()
        self.assertEqual(status, 0, output.getvalue())
        self.assertEqual(output.getvalue().count('spoken_contains not applied'), 11)


if __name__ == '__main__':
    unittest.main()
