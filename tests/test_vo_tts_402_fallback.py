"""Machine pass 2026-12-08 (queue gemini-tts-402-fallback). No network, no credentials, no audio.

On 12-08 every Gemini TTS model returned HTTP 402 (prepay credits depleted). The synth retried all
three models, died, and the run voiced the film by hand with dispatch_vo_edge.py plus a new
vo_edge_finish.py. These pin the repair: a 402 is final on the first call, the synth runs the edge
path itself, and the email credits the voice that actually spoke.
"""
import io
import json
import os
import sys
import unittest
import urllib.error
from unittest.mock import patch

from scripts import vo_synth_gemini as synth

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "scripts"))
import dispatch_email  # noqa: E402
from visible_copy_check import check_email_copy  # noqa: E402

GEMINI_CREDIT = ("Gemini native TTS, voice Sulafat, model gemini-3.1-flash-tts-preview, a preset voice "
                 "with a SynthID watermark, not a clone")


def http_error(code):
    return urllib.error.HTTPError("https://example.invalid", code, "x", {}, io.BytesIO(b""))


class CreditsExhaustedTests(unittest.TestCase):
    def test_402_is_final_on_the_first_call(self):
        with patch.object(synth, "_synth_once", side_effect=http_error(402)) as once, \
                patch.object(synth.time, "sleep") as sleep:
            with self.assertRaises(synth.CreditsExhausted):
                synth._synth_retry("prompt")
        self.assertEqual(once.call_count, 1, "a 402 must not be retried or failed over")
        sleep.assert_not_called()

    def test_403_is_final_on_the_first_call(self):
        with patch.object(synth, "_synth_once", side_effect=http_error(403)) as once, \
                patch.object(synth.time, "sleep") as sleep:
            with self.assertRaises(synth.CreditsExhausted):
                synth._synth_retry("prompt")
        self.assertEqual(once.call_count, 1, "a 403 must not be retried or failed over")
        sleep.assert_not_called()

    def test_a_video_model_is_refused_before_any_request(self):
        # Owner, December 8th, 2026: no daily run may reach a video model. No retry either.
        with patch.object(synth, "MODEL", "veo-3.1-generate-preview"), \
                patch.object(synth, "FALLBACK", "veo-3.1-generate-preview"), \
                patch.object(synth, "SECOND_FALLBACK", "veo-3.1-generate-preview"), \
                patch.object(synth.urllib.request, "urlopen") as http, patch.object(synth.time, "sleep"):
            with self.assertRaises(synth.paid_outputs.Refused):
                synth._synth_retry("prompt")
        http.assert_not_called()

    def test_500_still_retries_and_fails_over(self):
        with patch.object(synth, "_synth_once", side_effect=http_error(500)) as once, \
                patch.object(synth.time, "sleep"):
            with self.assertRaises(RuntimeError) as ctx:
                synth._synth_retry("prompt")
        self.assertNotIsInstance(ctx.exception, synth.CreditsExhausted)
        self.assertGreater(once.call_count, 4)

    def test_fallback_runs_the_edge_take_then_the_finish(self):
        calls = []

        def run(cmd, **kw):
            calls.append((os.path.basename(cmd[-1]), kw.get("env", {}).get("VO_FALLBACK_REASON")))
            return type("Done", (), {"returncode": 0})()

        with patch.dict(os.environ, {"VO_EDGE_FALLBACK": "1"}), \
                patch.object(synth.subprocess, "run", side_effect=run), \
                patch.dict(sys.modules, {"vo_envelope": type("M", (), {"main": staticmethod(lambda: None)})}):
            self.assertEqual(synth._edge_fallback(), 0)
        self.assertEqual([c[0] for c in calls], ["dispatch_vo_edge.py", "vo_edge_finish.py"])
        self.assertTrue(all("402" in (c[1] or "") for c in calls))

    def test_fallback_can_be_turned_off(self):
        with patch.dict(os.environ, {"VO_EDGE_FALLBACK": "0"}), \
                patch.object(synth.subprocess, "run") as run:
            with self.assertRaises(SystemExit):
                synth._edge_fallback()
        run.assert_not_called()


class VoiceCreditTests(unittest.TestCase):
    EDGE = {"backend": "edge-tts", "voice": "en-US-AndrewMultilingualNeural"}

    def test_edge_take_replaces_a_gemini_credit(self):
        credit, note = dispatch_email.voice_credit(GEMINI_CREDIT, self.EDGE)
        self.assertIn("edge-tts", credit)
        self.assertNotIn("SynthID", credit)
        self.assertIn("REPLACED", note)

    def test_edge_take_fills_an_empty_credit_and_keeps_a_custom_one(self):
        self.assertIn("AndrewMultilingual", dispatch_email.voice_credit("", self.EDGE)[0])
        self.assertEqual(dispatch_email.voice_credit("Andrew, Microsoft neural", self.EDGE),
                         ("Andrew, Microsoft neural", ""))

    def test_gemini_take_keeps_its_credit(self):
        rep = {"backend": "gemini-tts", "voice": "Sulafat", "model": "gemini-3.1-flash-tts-preview"}
        self.assertEqual(dispatch_email.voice_credit(GEMINI_CREDIT, rep), (GEMINI_CREDIT, ""))
        self.assertIn("SynthID", dispatch_email.voice_credit("", rep)[0])

    def test_every_derived_credit_passes_the_email_copy_rules(self):
        reps = [self.EDGE, {"backend": "gemini-tts", "voice": "Sulafat", "model": "gemini-3.1-flash-tts-preview"}]
        for rep in reps:
            credit, _ = dispatch_email.voice_credit("", rep)
            self.assertEqual(check_email_copy("Ready to post", f"<p>Voice, {credit}</p>")["status"], "PASS", credit)

    def test_the_shipped_12_08_report_reads_as_edge(self):
        path = os.path.join(os.path.dirname(__file__), "..", "runs", "2026-12-08", "vo_report.json")
        rep = json.load(open(path))
        self.assertIn("edge-tts", dispatch_email.voice_credit(GEMINI_CREDIT, rep)[0])


if __name__ == "__main__":
    unittest.main()
