import argparse
import json
import sys
from collections import Counter
from pathlib import Path
from typing import Any


DEFAULT_MANIFEST = Path(__file__).with_name("manifest.json")


def load_json_file(path: Path) -> dict[str, Any]:
    try:
        with path.open("r", encoding="utf-8") as handle:
            data = json.load(handle)
    except json.JSONDecodeError as exc:
        raise ValueError(f"Invalid JSON in {path}: {exc.msg}") from exc
    except OSError as exc:
        raise ValueError(f"Unable to read {path}: {exc}") from exc

    if not isinstance(data, dict):
        raise ValueError(f"{path} must contain a JSON object")
    return data


def load_manifest(path: Path = DEFAULT_MANIFEST) -> dict[str, Any]:
    manifest = load_json_file(path)
    metrics = manifest.get("metrics")
    workflows = manifest.get("workflows")
    if not isinstance(metrics, list) or not isinstance(workflows, list):
        raise ValueError(f"{path} must define 'workflows' and 'metrics' arrays")
    return manifest


def _metric_definitions(manifest: dict[str, Any]) -> dict[str, dict[str, Any]]:
    return {
        item["name"]: item
        for item in manifest.get("metrics", [])
        if isinstance(item, dict) and isinstance(item.get("name"), str)
    }


def _workflow_names(manifest: dict[str, Any]) -> dict[str, str]:
    return {
        item["id"]: item.get("name", item["id"])
        for item in manifest.get("workflows", [])
        if isinstance(item, dict) and isinstance(item.get("id"), str)
    }


def _as_number(value: Any, field: str, metric_name: str) -> float:
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"Metric {metric_name} field '{field}' must be numeric")
    return float(value)


def _regression_percent(value: float, baseline: float, direction: str) -> float:
    if baseline == 0:
        return 0 if value == 0 else 100
    if direction == "higher":
        return ((baseline - value) / abs(baseline)) * 100
    return ((value - baseline) / abs(baseline)) * 100


def evaluate_metric(metric: dict[str, Any], manifest: dict[str, Any]) -> dict[str, Any]:
    name = metric.get("name")
    if not isinstance(name, str):
        raise ValueError("Metric entry missing string field 'name'")

    value = _as_number(metric.get("value"), "value", name)
    unit = str(metric.get("unit", ""))
    definitions = _metric_definitions(manifest)
    definition = definitions.get(name, {})
    direction = metric.get("direction", definition.get("direction", "lower"))
    if direction not in {"lower", "higher"}:
        raise ValueError(f"Metric {name} has unsupported direction '{direction}'")

    baseline_value = metric.get("baseline")
    workflow_id = definition.get("workflow")
    workflows = _workflow_names(manifest)
    workflow_name = workflows.get(workflow_id, "Unmapped workflow")

    if baseline_value is None:
        return {
            "name": name,
            "workflow": workflow_name,
            "status": "informational",
            "value": value,
            "baseline": None,
            "unit": unit,
            "regressionPercent": None,
        }

    baseline = _as_number(baseline_value, "baseline", name)
    regression = _regression_percent(value, baseline, str(direction))
    warn_threshold = float(
        metric.get(
            "warnRegressionPercent",
            metric.get("thresholdPercent", definition.get("warnRegressionPercent", 10)),
        )
    )
    fail_threshold = float(
        metric.get(
            "failRegressionPercent",
            definition.get("failRegressionPercent", max(warn_threshold * 2, warn_threshold)),
        )
    )

    status = "pass"
    if regression >= fail_threshold:
        status = "fail"
    elif regression >= warn_threshold:
        status = "warn"

    return {
        "name": name,
        "workflow": workflow_name,
        "status": status,
        "value": value,
        "baseline": baseline,
        "unit": unit,
        "regressionPercent": regression,
    }


def _format_number(value: float | None) -> str:
    if value is None:
        return "-"
    if value.is_integer():
        return str(int(value))
    return f"{value:.2f}".rstrip("0").rstrip(".")


def _format_percent(value: float | None) -> str:
    if value is None:
        return "-"
    return f"{value:.1f}%"


def _normalise_results(results: list[dict[str, Any]] | dict[str, Any]) -> list[dict[str, Any]]:
    if isinstance(results, list):
        return results
    return [results]


def build_report(results: list[dict[str, Any]] | dict[str, Any], manifest: dict[str, Any]) -> str:
    runs = _normalise_results(results)
    evaluated: list[tuple[dict[str, Any], dict[str, Any]]] = []
    counts: Counter[str] = Counter()

    for run in runs:
        for metric in run.get("metrics", []):
            evaluated_metric = evaluate_metric(metric, manifest)
            counts[evaluated_metric["status"]] += 1
            evaluated.append((run, evaluated_metric))

    lines = [
        "# Zen Performance Report",
        "",
        "## Runs",
        "",
        "| Run ID | Platform | Commit |",
        "| --- | --- | --- |",
    ]
    for run in runs:
        lines.append(
            f"| {run.get('runId', 'unknown')} | {run.get('platform', 'unknown')} | {run.get('commit', 'unknown')} |"
        )

    lines.extend(
        [
            "",
            "## Summary",
            "",
            f"- pass: {counts['pass']}",
            f"- warn: {counts['warn']}",
            f"- fail: {counts['fail']}",
            f"- informational: {counts['informational']}",
            "",
            "## Metrics",
            "",
            "| Metric | Workflow | Status | Value | Baseline | Regression |",
            "| --- | --- | --- | --- | --- | --- |",
        ]
    )

    for _run, metric in sorted(evaluated, key=lambda item: item[1]["name"]):
        unit = metric["unit"]
        value = _format_number(metric["value"])
        baseline = _format_number(metric["baseline"])
        lines.append(
            f"| {metric['name']} | {metric['workflow']} | {metric['status']} | {value} {unit} | {baseline} {unit} | {_format_percent(metric['regressionPercent'])} |"
        )

    lines.append("")
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description=(
            "Generate a Markdown report from Zen performance benchmark JSON. "
            "Result files must contain runId, platform, commit, and a metrics array."
        )
    )
    parser.add_argument("results", nargs="+", help="JSON benchmark result file(s).")
    parser.add_argument(
        "--manifest",
        default=str(DEFAULT_MANIFEST),
        help="Metric manifest JSON. Defaults to scripts/perf/manifest.json.",
    )
    parser.add_argument("--output", help="Write Markdown report to this path.")
    args = parser.parse_args(argv)

    try:
        manifest = load_manifest(Path(args.manifest))
        result_objects = [load_json_file(Path(item)) for item in args.results]
        report = build_report(result_objects, manifest)
        if args.output:
            Path(args.output).write_text(report, encoding="utf-8")
        else:
            print(report)
        return 0
    except ValueError as exc:
        print(str(exc), file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
