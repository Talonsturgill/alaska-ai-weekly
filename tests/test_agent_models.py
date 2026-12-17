"""Every agent runs Opus 5.5 at medium effort (owner, 2026-12-09 and 2026-12-16).

The owner's words, 2026-12-09: "Don't ever run anything on Fable unless I explicitly say so" and
"Everything should run on Opus 5.5 medium by default." A 2026-12-12 switch left all ten agents here
on Fable until 2026-12-16, where the cost meter could not even price them. This test fails any agent,
setting or routine prompt that names another model.
"""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ALLOWED = "claude-opus-5-5"
OTHER = re.compile(r"claude-(fable|sonnet|haiku)[\w.-]*", re.I)


class AgentModelTests(unittest.TestCase):
    def test_every_agent_names_opus_5_5(self):
        agents = sorted((ROOT / ".claude" / "agents").glob("*.md"))
        self.assertTrue(agents)
        for path in agents:
            front = path.read_text().split("---")[1]
            m = re.search(r"^model:\s*(\S+)\s*$", front, re.M)
            self.assertIsNotNone(m, f"{path.name} names no model; it would inherit, name {ALLOWED}")
            self.assertEqual(m.group(1), ALLOWED, f"{path.name} runs {m.group(1)}, the owner's rule is {ALLOWED}")

    def test_settings_keep_medium_effort(self):
        settings = json.loads((ROOT / ".claude" / "settings.json").read_text())
        self.assertEqual(settings.get("effortLevel"), "medium")
        self.assertNotIn("model", settings)

    def test_no_prompt_names_another_model(self):
        for path in [ROOT / "CLAUDE.md", *sorted((ROOT / "prompts").glob("*.md"))]:
            hits = OTHER.findall(path.read_text())
            self.assertEqual(hits, [], f"{path.name} names another model: {hits}")


if __name__ == "__main__":
    unittest.main()
