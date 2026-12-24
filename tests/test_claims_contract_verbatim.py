"""on_screen_verbatim binds a claim the cut carries, and only that (machine pass 2026-12-22).

12-22: claims_contract_check failed c17's verbatim rule though the cut neither drew nor spoke c17,
so the run relaxed the flag with a contract_note. Verbatim now applies when the claim is must_ship,
drawn, spoken in the VO, or named by id in the episode source.
"""
import contextlib
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from scripts import claims_contract_check as check

CLAIM = {'id': 'c17', 'spoken': 'The same session warned that technology can add burden.',
         'on_screen': 'ENHANCE CARE · OR ADD BURDEN',
         'contract': {'must_ship': False, 'on_screen_verbatim': True}}


class VerbatimScopeTests(unittest.TestCase):
    def run_contract(self, engine, vo='A clinician reviews every note.', claim=None):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            paths = {name: root / name for name in ('claims.json', 'vo.txt', 'EpTest.tsx', 'props.json')}
            paths['claims.json'].write_text(json.dumps({'claims': [claim or CLAIM]}))
            paths['vo.txt'].write_text(vo)
            paths['EpTest.tsx'].write_text(engine)
            paths['props.json'].write_text('{}')
            (root / 'Root.tsx').write_text('')
            argv = ['check', '--claims', str(paths['claims.json']), '--vo', str(paths['vo.txt']),
                    '--engine', str(paths['EpTest.tsx']), '--props', str(paths['props.json'])]
            output = io.StringIO()
            with patch('sys.argv', argv), contextlib.redirect_stdout(output), \
                    patch.object(check, 'dynamic_labels', return_value=([], 'test route')):
                result = check.main()
            return result, output.getvalue()

    def test_undrawn_unspoken_claim_is_not_failed(self):
        status, output = self.run_contract('<text>HUMAN REVIEW</text>')
        self.assertEqual(status, 0, output)
        self.assertIn('NOTE c17: on_screen_verbatim not applied', output)

    def test_spoken_claim_with_paraphrased_card_fails(self):
        status, output = self.run_contract('<text>CARE OR BURDEN</text>',
                                           vo='The same session warned that technology can add burden.')
        self.assertEqual(status, 1)
        self.assertIn('c17: requires on_screen_verbatim', output)

    def test_card_tagged_with_claim_id_fails_when_paraphrased(self):
        status, output = self.run_contract('{/* c17 */}<text>CARE OR BURDEN</text>')
        self.assertEqual(status, 1)
        self.assertIn('c17: requires on_screen_verbatim', output)

    def test_must_ship_claim_still_checked(self):
        claim = dict(CLAIM, contract={'must_ship': True, 'on_screen_verbatim': True})
        status, output = self.run_contract('<text>HUMAN REVIEW</text>', claim=claim)
        self.assertEqual(status, 1)
        self.assertIn('c17: requires on_screen_verbatim', output)

    def test_verbatim_card_passes(self):
        status, output = self.run_contract('<text>ENHANCE CARE · OR ADD BURDEN</text>')
        self.assertEqual(status, 0, output)

    def test_shipped_1222_with_c17_verbatim_restored_passes(self):
        repo = Path(__file__).resolve().parents[1]
        doc = json.loads((repo / 'runs/2026-12-22/claims.json').read_text())
        for claim in doc['claims']:
            if claim['id'] == 'c17':
                claim['contract']['on_screen_verbatim'] = True
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / 'claims.json'
            path.write_text(json.dumps(doc))
            argv = ['check', '--claims', str(path), '--vo', str(repo / 'runs/2026-12-22/vo_script.txt'),
                    '--engine', str(repo / 'video-engine/src/Ep1222.tsx')]
            output = io.StringIO()
            with patch('sys.argv', argv), contextlib.redirect_stdout(output):
                status = check.main()
        self.assertEqual(status, 0, output.getvalue())
        self.assertIn('NOTE c17: on_screen_verbatim not applied', output.getvalue())

    def test_other_id_prefix_does_not_count(self):
        status, _ = self.run_contract('{/* c170 */}<text>HUMAN REVIEW</text>')
        self.assertEqual(status, 0)


if __name__ == '__main__':
    unittest.main()
