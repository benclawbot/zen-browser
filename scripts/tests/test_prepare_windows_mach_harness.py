import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts import prepare_windows_mach_harness as harness


class PrepareWindowsMachHarnessTest(unittest.TestCase):
    def test_mozconfig_enables_artifact_msvc_build(self):
        mozconfig = harness.mozconfig_text()

        self.assertIn("--host=x86_64-pc-windows-msvc", mozconfig)
        self.assertIn("--target=x86_64-pc-windows-msvc", mozconfig)
        self.assertIn("--enable-artifact-builds", mozconfig)

    def test_validate_mozillabuild_reports_missing_make(self):
        root = Path(tempfile.mkdtemp())
        (root / "VERSION").write_text("4.2.1\n", encoding="ascii")
        (root / "start-shell.bat").write_text("@echo off\n", encoding="ascii")
        (root / "msys2" / "usr" / "bin").mkdir(parents=True)
        (root / "msys2" / "usr" / "bin" / "sh.exe").write_text("", encoding="ascii")

        missing = harness.validate_mozillabuild(root)

        self.assertEqual(missing, [str(root / "msys2" / "usr" / "bin" / "make.exe")])

    def test_robocopy_command_excludes_existing_object_directory(self):
        command = harness.robocopy_command(Path("C:/repo/engine"), Path("C:/zen-mach-src"))

        self.assertEqual(command[:3], ["robocopy", "C:\\repo\\engine", "C:\\zen-mach-src"])
        self.assertIn("/MIR", command)
        self.assertIn("/XD", command)
        self.assertIn(".git", command)
        self.assertIn(".hg", command)
        self.assertIn("obj-x86_64-pc-windows-msvc", command)

    def test_mach_env_points_to_mozillabuild_and_mozconfig(self):
        env = harness.mach_env(
            Path("C:/mozilla-build"),
            Path("C:/zen-mach-src/.mozconfig"),
            {"PATH": "C:\\Windows"},
        )

        self.assertEqual(env["MOZILLABUILD"], "C:\\mozilla-build\\")
        self.assertEqual(env["MOZCONFIG"], "C:\\zen-mach-src\\.mozconfig")
        self.assertTrue(env["PATH"].startswith("C:\\mozilla-build\\msys2\\usr\\bin;"))

    @patch("scripts.prepare_windows_mach_harness.shutil.which", return_value="C:\\Python311\\python3.11.exe")
    def test_configure_commands_regenerate_test_manifest_backend(self, _which):
        commands = harness.configure_commands("zen/tests/preferences")

        self.assertEqual(commands[0], ["C:\\Python311\\python3.11.exe", "mach", "configure"])
        self.assertEqual(
            commands[1],
            ["C:\\Python311\\python3.11.exe", "mach", "build-backend", "-b", "TestManifest"],
        )
        self.assertEqual(commands[2][-1], "zen/tests/preferences")


if __name__ == "__main__":
    unittest.main()
