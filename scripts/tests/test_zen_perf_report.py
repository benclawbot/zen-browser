import json
import tempfile
import unittest
from pathlib import Path

from scripts.perf.zen_perf_report import (
    build_report,
    evaluate_metric,
    load_json_file,
    load_manifest,
    main,
)


class ZenPerfReportTests(unittest.TestCase):
    def test_manifest_tracks_required_zen_workflows(self):
        manifest = load_manifest(Path("scripts/perf/manifest.json"))
        metric_names = {metric["name"] for metric in manifest["metrics"]}

        self.assertIn("startup.cold_ms", metric_names)
        self.assertIn("memory.idle_private_mb", metric_names)
        self.assertIn("tabs.switch_ms", metric_names)
        self.assertIn("workspaces.switch_ms", metric_names)
        self.assertIn("split_view.open_close_ms", metric_names)
        self.assertIn("glance.open_close_ms", metric_names)
        self.assertIn("media.idle_cpu_percent", metric_names)
        self.assertIn("session_restore.restore_ms", metric_names)

    def test_evaluate_metric_classifies_pass_warn_fail_and_informational(self):
        manifest = {
            "metrics": [
                {
                    "name": "startup.cold_ms",
                    "direction": "lower",
                    "warnRegressionPercent": 10,
                    "failRegressionPercent": 20,
                },
                {
                    "name": "throughput.score",
                    "direction": "higher",
                    "warnRegressionPercent": 5,
                    "failRegressionPercent": 10,
                },
            ]
        }

        self.assertEqual(
            evaluate_metric(
                {"name": "startup.cold_ms", "value": 107, "baseline": 100, "unit": "ms"},
                manifest,
            )["status"],
            "pass",
        )
        self.assertEqual(
            evaluate_metric(
                {"name": "startup.cold_ms", "value": 115, "baseline": 100, "unit": "ms"},
                manifest,
            )["status"],
            "warn",
        )
        self.assertEqual(
            evaluate_metric(
                {"name": "startup.cold_ms", "value": 125, "baseline": 100, "unit": "ms"},
                manifest,
            )["status"],
            "fail",
        )
        self.assertEqual(
            evaluate_metric(
                {"name": "throughput.score", "value": 91, "baseline": 100, "unit": "score"},
                manifest,
            )["status"],
            "warn",
        )
        self.assertEqual(
            evaluate_metric({"name": "tabs.switch_ms", "value": 42, "unit": "ms"}, manifest)[
                "status"
            ],
            "informational",
        )

    def test_build_report_is_stable_and_summarizes_status_counts(self):
        manifest = {
            "workflows": [{"id": "startup", "name": "Cold startup"}],
            "metrics": [
                {
                    "name": "startup.cold_ms",
                    "workflow": "startup",
                    "direction": "lower",
                    "warnRegressionPercent": 10,
                    "failRegressionPercent": 20,
                }
            ],
        }
        results = [
            {
                "runId": "local-1",
                "platform": "windows",
                "commit": "abcdef0",
                "metrics": [
                    {"name": "startup.cold_ms", "value": 115, "baseline": 100, "unit": "ms"},
                    {"name": "tabs.switch_ms", "value": 42, "unit": "ms"},
                ],
            }
        ]

        report = build_report(results, manifest)

        self.assertIn("# Zen Performance Report", report)
        self.assertIn("Run ID | Platform | Commit", report)
        self.assertIn("local-1 | windows | abcdef0", report)
        self.assertIn("pass: 0", report)
        self.assertIn("warn: 1", report)
        self.assertIn("fail: 0", report)
        self.assertIn("informational: 1", report)
        self.assertIn("startup.cold_ms | Cold startup | warn", report)
        self.assertIn("tabs.switch_ms | Unmapped workflow | informational", report)

    def test_cli_writes_report_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            manifest_path = tmp_path / "manifest.json"
            results_path = tmp_path / "results.json"
            output_path = tmp_path / "report.md"
            manifest_path.write_text(
                json.dumps(
                    {
                        "workflows": [{"id": "startup", "name": "Cold startup"}],
                        "metrics": [
                            {
                                "name": "startup.cold_ms",
                                "workflow": "startup",
                                "direction": "lower",
                                "warnRegressionPercent": 10,
                                "failRegressionPercent": 20,
                            }
                        ],
                    }
                ),
                encoding="utf-8",
            )
            results_path.write_text(
                json.dumps(
                    {
                        "runId": "cli-run",
                        "platform": "linux",
                        "commit": "1234567",
                        "metrics": [
                            {
                                "name": "startup.cold_ms",
                                "value": 95,
                                "baseline": 100,
                                "unit": "ms",
                            }
                        ],
                    }
                ),
                encoding="utf-8",
            )

            exit_code = main(
                [
                    str(results_path),
                    "--manifest",
                    str(manifest_path),
                    "--output",
                    str(output_path),
                ]
            )

            self.assertEqual(exit_code, 0)
            self.assertIn("cli-run | linux | 1234567", output_path.read_text(encoding="utf-8"))

    def test_invalid_json_reports_clear_error(self):
        with tempfile.TemporaryDirectory() as tmp:
            invalid_path = Path(tmp) / "broken.json"
            invalid_path.write_text("{not json", encoding="utf-8")

            with self.assertRaisesRegex(ValueError, "Invalid JSON"):
                load_json_file(invalid_path)


if __name__ == "__main__":
    unittest.main()
