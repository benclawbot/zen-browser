import tempfile
import textwrap
import unittest
from pathlib import Path

from scripts.check_fork_docs import check_docs


class ForkDocsCheckTests(unittest.TestCase):
    def write_repo(self, readme: str, maintenance: str, issue_config: str):
        root = Path(tempfile.mkdtemp())
        (root / ".github" / "ISSUE_TEMPLATE").mkdir(parents=True)
        (root / "docs").mkdir()
        (root / "README.md").write_text(textwrap.dedent(readme).strip() + "\n", encoding="utf-8")
        (root / "docs" / "fork-maintenance.md").write_text(
            textwrap.dedent(maintenance).strip() + "\n",
            encoding="utf-8",
        )
        (root / ".github" / "ISSUE_TEMPLATE" / "config.yml").write_text(
            textwrap.dedent(issue_config).strip() + "\n",
            encoding="utf-8",
        )
        return root

    def test_check_docs_accepts_complete_fork_documentation(self):
        root = self.write_repo(
            """
            # Zen Browser

            ## Fork Status
            This repository is a downstream fork of zen-browser/desktop.

            ## Upstream Sync Policy
            Sync from upstream dev before feature work.

            ## Branch Policy
            Use dev for integration and codex/* for agent branches.

            ## Issue Routing
            Product bugs go upstream; fork-specific build issues can be filed here.
            """,
            """
            # Fork Maintenance

            ## Purpose
            Keep this fork close to upstream while testing local automation.

            ## Upstream Sync
            Pull upstream dev before local changes.

            ## Local Verification
            Run python scripts/check_fork_docs.py before proposing docs changes.
            """,
            """
            blank_issues_enabled: false
            contact_links:
              - name: Upstream Zen product bugs
                url: https://github.com/zen-browser/desktop/issues
                about: Report general Zen Browser bugs upstream.
              - name: Fork-specific build issues
                url: https://github.com/benclawbot/zen-browser/issues/new?template=fork_issue.yml
                about: Report issues caused by this fork only.
            """,
        )

        result = check_docs(root)

        self.assertTrue(result.ok, result.messages)
        self.assertEqual(result.messages, [])

    def test_check_docs_reports_missing_required_sections(self):
        root = self.write_repo(
            """
            # Zen Browser

            General upstream README only.
            """,
            """
            # Fork Maintenance

            ## Purpose
            This file exists but is incomplete.
            """,
            """
            blank_issues_enabled: false
            contact_links:
              - name: Feature Request
                url: https://github.com/zen-browser/desktop/discussions
                about: Please use GitHub discussions for feature requests.
            """,
        )

        result = check_docs(root)

        self.assertFalse(result.ok)
        self.assertIn("README.md missing section: Fork Status", result.messages)
        self.assertIn("README.md missing section: Upstream Sync Policy", result.messages)
        self.assertIn("README.md missing section: Branch Policy", result.messages)
        self.assertIn("README.md missing section: Issue Routing", result.messages)
        self.assertIn("docs/fork-maintenance.md missing section: Upstream Sync", result.messages)
        self.assertIn("docs/fork-maintenance.md missing section: Local Verification", result.messages)
        self.assertIn(
            ".github/ISSUE_TEMPLATE/config.yml missing fork-specific issue routing",
            result.messages,
        )


if __name__ == "__main__":
    unittest.main()
