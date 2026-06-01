import assert from "node:assert/strict";
import test from "node:test";

import { buildPrivacyDiagnostics } from "../../src/zen/common/modules/ZenPrivacyDiagnostics.mjs";
import {
  buildPrivacyDiagnosticsSettingsModel,
  createPrivacyDiagnosticsExportAction,
  getPrivacyDiagnosticsSummary,
} from "../../src/zen/common/modules/ZenPrivacyDiagnosticsSettingsModel.mjs";

test("buildPrivacyDiagnosticsSettingsModel returns read-only settings sections", () => {
  const diagnostics = buildPrivacyDiagnostics({
    prefs: {
      "toolkit.telemetry.enabled": true,
      "toolkit.telemetry.unified": false,
      "network.trr.mode": 0,
      "privacy.globalprivacycontrol.enabled": true,
      "privacy.userContext.enabled": true,
      "privacy.userContext.ui.enabled": true,
    },
    lockedPrefs: ["toolkit.telemetry.unified"],
    siteExceptions: [
      "http://localhost:3000/callback",
      "https://private.example.test/login?token=secret",
    ],
    certificateAuthAvailable: false,
    generatedAt: "2026-05-31T00:00:00.000Z",
  });

  const model = buildPrivacyDiagnosticsSettingsModel(diagnostics);

  assert.deepEqual(
    model.sections.map(section => section.id),
    [
      "telemetry",
      "dnsOverHttps",
      "trackingProtection",
      "certificates",
      "localhostExceptions",
      "containers",
    ]
  );
  assert.equal(model.readOnly, true);
  assert.equal(model.sections.every(section => section.readOnly), true);
  assert.equal(
    model.sections.some(section =>
      section.rows.some(row => row.writePreference || row.command)
    ),
    false
  );

  const telemetry = model.sectionById.get("telemetry");
  assert.equal(telemetry.status, "warning");
  assert.equal(telemetry.rows[0].kind, "preference");
  assert.equal(telemetry.rows[0].name, "toolkit.telemetry.enabled");
  assert.equal(telemetry.rows[0].locked, false);
  assert.equal(telemetry.rows[1].locked, true);

  const localhostExceptions = model.sectionById.get("localhostExceptions");
  assert.deepEqual(localhostExceptions.rows, [
    {
      id: "localhostExceptions-0",
      kind: "origin",
      value: "http://localhost:3000",
      status: "ok",
      locked: false,
      readOnly: true,
    },
  ]);
});

test("getPrivacyDiagnosticsSummary counts warnings and missing data", () => {
  const diagnostics = buildPrivacyDiagnostics({
    prefs: {
      "toolkit.telemetry.enabled": false,
      "toolkit.telemetry.unified": false,
      "toolkit.telemetry.archive.enabled": false,
      "browser.newtabpage.activity-stream.telemetry": false,
      "network.trr.mode": 5,
      "privacy.globalprivacycontrol.enabled": true,
      "privacy.userContext.enabled": null,
      "privacy.userContext.ui.enabled": true,
    },
    certificateAuthAvailable: false,
  });

  const model = buildPrivacyDiagnosticsSettingsModel(diagnostics);
  const summary = getPrivacyDiagnosticsSummary(model);

  assert.deepEqual(summary, {
    status: "warning",
    okCount: 4,
    warningCount: 1,
    unknownCount: 1,
    sectionCount: 6,
  });
});

test("createPrivacyDiagnosticsExportAction redacts external origins", () => {
  const diagnostics = buildPrivacyDiagnostics({
    prefs: {
      "toolkit.telemetry.enabled": false,
      "toolkit.telemetry.unified": false,
      "network.trr.mode": 5,
      "privacy.globalprivacycontrol.enabled": true,
      "privacy.userContext.enabled": true,
      "privacy.userContext.ui.enabled": true,
    },
    siteExceptions: [
      "http://localhost:8787/callback",
      "https://accounts.example.com/login?token=abc",
    ],
    generatedAt: "2026-05-31T00:00:00.000Z",
  });

  const action = createPrivacyDiagnosticsExportAction(diagnostics);

  assert.equal(action.id, "copy-sanitized-privacy-diagnostics");
  assert.equal(action.readOnly, true);
  assert.equal(action.l10nId, "zen-privacy-diagnostics-export-copy");
  assert.equal(action.payload.siteExceptions[0], "http://localhost:8787");
  assert.equal(action.payload.siteExceptions[1], "https://<redacted-host>");
  assert.equal(JSON.stringify(action.payload).includes("accounts.example.com"), false);
});
