"""A local episode component that shares a house name is an ordinary component.

Machine pass 2026-12-17 (queue: local-label-name-collision, reserved-copy-component-names).
Ep1217's own tag component was first named `Label`; text_fit, plate_overlap, zoom_clip and
visible_copy all failed the file with "Label/Type implementation is missing or imported; no local
geometry contract" and the run relaunched after renaming it `Slip`. On 2026-10-02 a microscope
drawing named `Scope` failed visible_copy with "Missing Scope.text". Both are rebuilt here from the
shipped Ep1217 source (read only, copied to a temp dir) and must pass.

    python3 -m pytest -q tests/test_local_component_names.py
"""
import os, re, subprocess, sys, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EP = os.path.join(ROOT, "video-engine", "src", "Ep1217.tsx")
CONTRACT = "no local geometry contract"


def run(check, path):
    p = subprocess.run([sys.executable, os.path.join(ROOT, "scripts", check), path],
                       cwd=ROOT, capture_output=True, text=True, timeout=180)
    return p.returncode, p.stdout + p.stderr


class LocalNames(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.mkdtemp()
        src = open(EP).read()
        # 1. the 12-17 draft: the local tag component named Label, no Type beside it
        cls.label = os.path.join(cls.tmp, "EpLabelLocal.tsx")
        open(cls.label, "w").write(re.sub(r"\bSlip\b", "Label", src))
        # 2. the 10-02 draft: a local drawing named Scope that takes no text prop
        i = src.index("const CuffTag")
        scope = (src[:i] + "const Scope: React.FC<{x: number; y: number}> = ({x, y}) => "
                 "(<g transform={`translate(${x} ${y})`}><rect width={40} height={90} /></g>);\n"
                 + src[i:])
        scope = scope.replace('<Slip x={280} y={560} text="FERRIES ON TIME"',
                              '<Scope x={20} y={20} /><Slip x={280} y={560} text="FERRIES ON TIME"', 1)
        assert "<Scope x={20}" in scope
        cls.scope = os.path.join(cls.tmp, "EpScopeLocal.tsx")
        open(cls.scope, "w").write(scope)

    def test_local_label_is_not_the_house_contract(self):
        for check in ("text_fit_check.py", "plate_overlap_check.py", "zoom_clip_check.py"):
            code, out = run(check, self.label)
            self.assertNotIn(CONTRACT, out, check)
            self.assertEqual(code, 0, f"{check}: {out[-600:]}")
        # visible_copy still reads a local Label's text as copy (more coverage, not less); its
        # one remaining note is the map-driven `text={txt}` it can't resolve, never the contract.
        _, out = run("visible_copy_check.py", self.label)
        self.assertNotIn(CONTRACT, out)

    def test_local_scope_without_text_is_not_a_carrier(self):
        code, out = run("visible_copy_check.py", self.scope)
        self.assertNotIn("Missing Scope.text", out)
        self.assertEqual(code, 0, out[-600:])

    def test_shipped_film_unchanged(self):
        for check in ("text_fit_check.py", "plate_overlap_check.py", "zoom_clip_check.py",
                      "visible_copy_check.py"):
            code, out = run(check, EP)
            self.assertEqual(code, 0, f"{check}: {out[-600:]}")


if __name__ == "__main__":
    unittest.main()
