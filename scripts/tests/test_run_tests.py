import sys
import unittest
from unittest.mock import patch

from scripts import run_tests


class RunTestsCommandTest(unittest.TestCase):
    @patch("scripts.run_tests.shutil.which", return_value="C:\\Python311\\python3.11.exe")
    def test_mach_command_prefers_python311_on_windows(self, _which):
        command = run_tests.mach_command(["--headless"], ["zen/tests/preferences"], platform="win32")

        self.assertEqual(command[0], "C:\\Python311\\python3.11.exe")
        self.assertEqual(command[1:3], ["mach", "test"])
        self.assertIn("--headless", command)
        self.assertIn("zen/tests/preferences", command)

    @patch("scripts.run_tests.shutil.which", return_value=None)
    def test_mach_command_falls_back_to_current_python_on_windows(self, _which):
        command = run_tests.mach_command([], ["zen/tests/preferences"], platform="win32")

        self.assertEqual(command[:3], [sys.executable, "mach", "test"])

    def test_mach_command_uses_executable_script_on_unix(self):
        command = run_tests.mach_command([], ["zen/tests/preferences"], platform="linux")

        self.assertEqual(command, ["./mach", "test", "zen/tests/preferences"])

    @patch("scripts.run_tests.subprocess.run")
    def test_run_mach_command_returns_child_exit_code(self, run):
        run.return_value.returncode = 7

        self.assertEqual(run_tests.run_mach_command(["python", "mach", "test"]), 7)
        run.assert_called_once_with(["python", "mach", "test"])


if __name__ == "__main__":
    unittest.main()
