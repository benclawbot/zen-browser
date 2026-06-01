import argparse
import re
import sys
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class CheckResult:
    ok: bool
    messages: list[str]


def _read_text(path: Path, messages: list[str]) -> str:
    if not path.exists():
        messages.append(f"{path.as_posix()} missing")
        return ""
    return path.read_text(encoding="utf-8")


def _has_heading(markdown: str, heading: str) -> bool:
    pattern = re.compile(rf"^#+\s+{re.escape(heading)}\s*$", re.IGNORECASE | re.MULTILINE)
    return bool(pattern.search(markdown))


def _require_headings(
    markdown: str,
    display_path: str,
    headings: tuple[str, ...],
    messages: list[str],
) -> None:
    for heading in headings:
        if not _has_heading(markdown, heading):
            messages.append(f"{display_path} missing section: {heading}")


def _check_issue_routing(config_text: str, messages: list[str]) -> None:
    has_upstream = "github.com/zen-browser/desktop/issues" in config_text
    has_fork_specific = "Fork-specific build issues" in config_text
    if not (has_upstream and has_fork_specific):
        messages.append(".github/ISSUE_TEMPLATE/config.yml missing fork-specific issue routing")


def check_docs(repo_root: Path) -> CheckResult:
    repo_root = repo_root.resolve()
    messages: list[str] = []

    readme = _read_text(repo_root / "README.md", messages)
    maintenance = _read_text(repo_root / "docs" / "fork-maintenance.md", messages)
    issue_config = _read_text(repo_root / ".github" / "ISSUE_TEMPLATE" / "config.yml", messages)

    _require_headings(
        readme,
        "README.md",
        ("Fork Status", "Upstream Sync Policy", "Branch Policy", "Issue Routing"),
        messages,
    )
    _require_headings(
        maintenance,
        "docs/fork-maintenance.md",
        ("Purpose", "Upstream Sync", "Local Verification"),
        messages,
    )
    _check_issue_routing(issue_config, messages)

    return CheckResult(ok=not messages, messages=messages)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Verify fork maintenance documentation.")
    parser.add_argument(
        "repo_root",
        nargs="?",
        default=".",
        help="Repository root to check. Defaults to the current directory.",
    )
    args = parser.parse_args(argv)

    result = check_docs(Path(args.repo_root))
    if result.ok:
        print("Fork documentation check passed.")
        return 0

    print("Fork documentation check failed:")
    for message in result.messages:
        print(f"- {message}")
    return 1


if __name__ == "__main__":
    sys.exit(main())
