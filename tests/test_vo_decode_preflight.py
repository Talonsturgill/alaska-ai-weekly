"""The faster-whisper decode path is checked before a take is paid for (2026-12-05: PyAV 19 broke
decode_audio and the soundcheck died after three paid takes)."""
import pathlib
import sys
import unittest
from unittest import mock

REPO = pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO / "scripts"))

import vo_synth_gemini as vs  # noqa: E402


class DecodePreflightTest(unittest.TestCase):
    def test_this_environment_decodes(self):
        vs._decode_preflight()

    def test_a_broken_decoder_stops_before_the_synth_with_the_remedy(self):
        import faster_whisper.audio as fa

        def broken(*_a, **_k):
            raise TypeError("open() got an unexpected keyword argument 'metadata_errors'")

        with mock.patch.object(fa, "decode_audio", broken):
            with self.assertRaises(SystemExit) as cm:
                vs._decode_preflight()
        msg = str(cm.exception)
        self.assertIn("setup_env.sh", msg)
        self.assertIn("No Gemini call was made", msg)

    def test_preflight_runs_before_the_first_take(self):
        src = (REPO / "scripts" / "vo_synth_gemini.py").read_text()
        main = src[src.index("def main():"):]
        self.assertLess(main.index("_decode_preflight()"), main.index("_synth_retry(prompt)"))


if __name__ == "__main__":
    unittest.main()
