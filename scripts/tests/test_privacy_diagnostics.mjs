import assert from "node:assert/strict";
import test from "node:test";

import {
  buildPrivacyDiagnostics,
  createSanitizedPrivacyExport,
  redactSiteException,
  summarizePref,
} from "../../src/zen/common/modules/ZenPrivacyDiagnostics.mjs";

test("summarizePref reports effective values and lock state", () => {
  assert.deepEqual(
    summarizePref(
      {
        "toolkit.telemetry.enabled": false,
      },
      "toolkit.telemetry.enabled",
      { expectedValue: false, lockedPrefs: new Set(["toolkit.telemetry.enabled"]) }
    ),
    {
      name: "toolkit.telemetry.enabled",
      value: false,
      expectedValue: false,
      matchesExpected: true,
      locked: true,
    }
  );
});

test("buildPrivacyDiagnostics groups telemetry, DoH, ETP, localhost, and containers", () => {
  const diagnostics = buildPrivacyDiagnostics({
    prefs: {
      "toolkit.telemetry.enabled": false,
      "toolkit.telemetry.unified": false,
      "network.trr.mode": 5,
      "privacy.globalprivacycontrol.enabled": true,
      "privacy.userContext.enabled": true,
      "privacy.userContext.ui.enabled": true,
    },
    lockedPrefs: ["toolkit.telemetry.enabled"],
    siteExceptions: [
      "http://localhost:8787",
      "https://accounts.example.com",
      "https://private.example.test/path?q=secret",
    ],
    certificateAuthAvailable: false,
  });

  assert.equal(diagnostics.telemetry.status, "ok");
  assert.equal(diagnostics.dnsOverHttps.status, "ok");
  assert.equal(diagnostics.trackingProtection.status, "ok");
  assert.equal(diagnostics.certificates.status, "warning");
  assert.equal(diagnostics.containers.status, "ok");
  assert.deepEqual(diagnostics.localhostExceptions.exceptions, [
    "http://localhost:8787",
  ]);
});

test("redactSiteException preserves localhost and redacts external origins", () => {
  assert.equal(redactSiteException("http://localhost:3000/callback"), "http://localhost:3000");
  assert.equal(redactSiteException("https://127.0.0.1:8443/foo"), "https://127.0.0.1:8443");
  assert.equal(redactSiteException("https://accounts.example.com/login?token=abc"), "https://<redacted-host>");
  assert.equal(redactSiteException("not a url"), "<invalid-url>");
});

test("createSanitizedPrivacyExport removes sensitive site data but keeps diagnostics", () => {
  const diagnostics = buildPrivacyDiagnostics({
    prefs: {
      "toolkit.telemetry.enabled": true,
      "toolkit.telemetry.unified": false,
      "network.trr.mode": 3,
      "privacy.globalprivacycontrol.enabled": false,
      "privacy.userContext.enabled": true,
      "privacy.userContext.ui.enabled": false,
    },
    siteExceptions: ["http://localhost:8787/item/1", "https://private.example.test/path"],
    generatedAt: "2026-05-31T00:00:00.000Z",
  });

  const exported = createSanitizedPrivacyExport(diagnostics);

  assert.equal(exported.generatedAt, "2026-05-31T00:00:00.000Z");
  assert.equal(exported.siteExceptions[0], "http://localhost:8787");
  assert.equal(exported.siteExceptions[1], "https://<redacted-host>");
  assert.equal(exported.telemetry.status, "warning");
  assert.equal(exported.dnsOverHttps.status, "warning");
  assert.equal(exported.trackingProtection.status, "warning");
  assert.equal(exported.containers.status, "warning");
  assert.equal(JSON.stringify(exported).includes("private.example.test"), false);
});
