import re
import unittest
from pathlib import Path


class ZenTestManifestTest(unittest.TestCase):
    def test_root_mozbuild_patch_includes_zen_directory(self):
        root_patch = Path("src/moz-build.patch")

        self.assertTrue(root_patch.exists())
        self.assertIn('+DIRS += ["zen/tests"]', root_patch.read_text())

    def test_mozbuild_registers_all_browser_manifests(self):
        tests_dir = Path("src/zen/tests")
        mozbuild = tests_dir / "moz.build"

        self.assertTrue(mozbuild.exists())
        manifest_paths = {
            str(path.relative_to(tests_dir)).replace("\\", "/")
            for path in tests_dir.glob("*/browser.toml")
        }
        registered_paths = set(re.findall(r'"([^"]+/browser\.toml)"', mozbuild.read_text()))

        self.assertEqual(registered_paths, manifest_paths)


if __name__ == "__main__":
    unittest.main()
