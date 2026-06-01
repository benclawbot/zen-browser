import argparse
import os
import shutil
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path


WINDOWS_SOURCE_PATH_LIMIT = 62
DEFAULT_TARGET = Path("C:/zen-mach-src")


@dataclass
class CommandResult:
    command: list[str]
    returncode: int


def windows_path(path: Path) -> str:
    return str(path).replace("/", "\\")


def source_path_too_long(path: Path, limit: int = WINDOWS_SOURCE_PATH_LIMIT) -> bool:
    return len(str(path.resolve())) > limit


def has_vcs_metadata(path: Path) -> bool:
    return (path / ".git").exists() or (path / ".hg").exists()


def mach_python_executable() -> str:
    return shutil.which("python3.11.exe") or shutil.which("python3.11") or sys.executable


def mozconfig_text() -> str:
    return "\n".join(
        [
            "ac_add_options --host=x86_64-pc-windows-msvc",
            "ac_add_options --target=x86_64-pc-windows-msvc",
            "ac_add_options --enable-artifact-builds",
            "",
        ]
    )


def validate_mozillabuild(mozillabuild: Path) -> list[str]:
    required = [
        mozillabuild / "VERSION",
        mozillabuild / "start-shell.bat",
        mozillabuild / "msys2" / "usr" / "bin" / "sh.exe",
        mozillabuild / "msys2" / "usr" / "bin" / "make.exe",
    ]
    return [str(path) for path in required if not path.exists()]


def robocopy_command(source_engine: Path, target_engine: Path) -> list[str]:
    return [
        "robocopy",
        windows_path(source_engine),
        windows_path(target_engine),
        "/MIR",
        "/MT:64",
        "/R:0",
        "/W:0",
        "/NFL",
        "/NDL",
        "/NJH",
        "/NP",
        "/XD",
        ".git",
        ".hg",
        "obj-x86_64-pc-windows-msvc",
    ]


def mach_env(mozillabuild: Path, mozconfig: Path, base_env: dict[str, str] | None = None) -> dict[str, str]:
    env = dict(base_env or os.environ)
    msys_bin = mozillabuild / "msys2" / "usr" / "bin"
    env["MOZILLABUILD"] = windows_path(mozillabuild) + "\\"
    env["MOZCONFIG"] = windows_path(mozconfig)
    env["PATH"] = f"{windows_path(msys_bin)};{env.get('PATH', '')}"
    return env


def mach_command(target_engine: Path, *args: str) -> list[str]:
    return [mach_python_executable(), "mach", *args]


def run(command: list[str], cwd: Path, env: dict[str, str] | None = None) -> CommandResult:
    completed = subprocess.run(command, cwd=cwd, env=env)
    return CommandResult(command=command, returncode=completed.returncode)


def configure_commands(test_path: str) -> list[list[str]]:
    python = mach_python_executable()
    return [
        [python, "mach", "configure"],
        [python, "mach", "build-backend", "-b", "TestManifest"],
        [
            python,
            "mach",
            "test-info",
            "report",
            "--show-manifests",
            test_path,
        ],
    ]


def prepare_harness(
    repo_root: Path,
    target_engine: Path,
    mozillabuild: Path,
    test_path: str,
    dry_run: bool,
    run_tests: bool,
) -> int:
    source_engine = repo_root / "engine"
    if not (source_engine / "mach").exists():
        print(f"missing generated engine at {source_engine}", file=sys.stderr)
        return 1

    missing = validate_mozillabuild(mozillabuild)
    if missing:
        print("MozillaBuild is missing required files:", file=sys.stderr)
        for path in missing:
            print(f"  {path}", file=sys.stderr)
        return 1

    if source_path_too_long(source_engine):
        print(
            f"source path is too long for Windows configure: {source_engine.resolve()}",
            file=sys.stderr,
        )

    copy_command = robocopy_command(source_engine, target_engine)
    print("copy:", " ".join(copy_command))
    if not dry_run:
        result = run(copy_command, repo_root)
        if result.returncode > 7:
            return result.returncode

    mozconfig = target_engine / ".mozconfig"
    print(f"write mozconfig: {mozconfig}")
    if not dry_run:
        target_engine.mkdir(parents=True, exist_ok=True)
        mozconfig.write_text(mozconfig_text(), encoding="ascii")

    env = mach_env(mozillabuild, mozconfig)
    commands = configure_commands(test_path)
    if run_tests:
        commands.append([mach_python_executable(), "mach", "test", test_path])
        if not has_vcs_metadata(target_engine):
            print(
                "warning: full artifact-backed mach test usually needs .git or .hg metadata "
                f"inside {target_engine}",
                file=sys.stderr,
            )

    for command in commands:
        print("run:", " ".join(command))
        if dry_run:
            continue
        result = run(command, target_engine, env)
        if result.returncode != 0:
            return result.returncode

    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Prepare a short-path Windows Mach harness for Zen browser tests."
    )
    parser.add_argument("--repo-root", default=Path(__file__).resolve().parent.parent)
    parser.add_argument("--target-engine", default=DEFAULT_TARGET)
    parser.add_argument("--mozillabuild", default=Path("C:/mozilla-build"))
    parser.add_argument("--test-path", default="zen/tests/preferences")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument(
        "--run-tests",
        action="store_true",
        help="Run mach test after configure and TestManifest generation.",
    )
    args = parser.parse_args(argv)

    return prepare_harness(
        repo_root=Path(args.repo_root),
        target_engine=Path(args.target_engine),
        mozillabuild=Path(args.mozillabuild),
        test_path=args.test_path,
        dry_run=args.dry_run,
        run_tests=args.run_tests,
    )


if __name__ == "__main__":
    sys.exit(main())
