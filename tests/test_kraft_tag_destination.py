"""lib/grocer.tsx KraftTag prints no word the episode did not write (machine pass 2026-12-09).

Queue kraft-tag-blank-face-destination: the 'blank' and 'smudge' faces always printed DESTINATION
from inside the lib, where text_fit and visible_copy never look, so Ep1209 cut 1 shipped a tag
reading DESTINATION that no board or VO line named, and the film editor and j1 both flagged it.
The word is now the `destination` prop with no default. Ep1011, the film that meant it, passes it
explicitly so its render is unchanged.
"""
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
SRC = ROOT / "video-engine" / "src"


class KraftTagDestination(unittest.TestCase):
    def test_lib_prints_no_default_word(self):
        lib = (SRC / "lib" / "grocer.tsx").read_text()
        self.assertNotIn(">DESTINATION<", lib, "a hardcoded face word is back in lib/grocer.tsx")
        self.assertRegex(lib, r"\{destination && <text[^>]*>\{destination\}</text>\}")
        self.assertRegex(lib, r"shade = 0, destination\}\) =>", "destination must have no default")

    def test_ep1011_keeps_its_word(self):
        ep = (SRC / "Ep1011.tsx").read_text()
        tags = re.findall(r"<KraftTag [^>]*", ep)
        self.assertTrue(tags)
        for t in tags:
            self.assertIn('destination="DESTINATION"', t, t[:120])


if __name__ == "__main__":
    unittest.main()
