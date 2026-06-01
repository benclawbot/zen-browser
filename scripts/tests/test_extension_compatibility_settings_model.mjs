import assert from "node:assert/strict";
import test from "node:test";

import {
  buildExtensionCompatibilityReport,
} from "../../src/zen/common/modules/ZenExtensionCompatibilityDiagnostics.mjs";
import {
  buildExtensionCompatibilitySettingsModel,
  createExtensionCompatibilityExportAction,
  getExtensionCompatibilitySummary,
} from "../../src/zen/common/modules/ZenExtensionCompatibilitySettingsModel.mjs";

test("buildExtensionCompatibilitySettingsModel renders read-only diagnostic sections", () => {
  const report = buildExtensionCompatibilityReport({
    nativeMessaging: { status: "missing", selected: null },
    permissionPrompt: {
      visible: false,
      actionable: true,
      origin: "https://example.test/not-extension",
      permissions: [],
    },
    passkeyFlow: {
      extensionInstalled: true,
      webauthnAvailable: false,
      nativeMessagingStatus: "missing",
      permissionPrompt: {
        visible: false,
        actionable: true,
        origin: "https://example.test/not-extension",
        permissions: [],
      },
      observedSteps: ["setup"],
    },
  });

  const model = buildExtensionCompatibilitySettingsModel(report);

  assert.equal(model.readOnly, true);
  assert.equal(model.status, "blocked");
  assert.deepEqual(
    model.sections.map(section => section.id),
    ["nativeMessaging", "permissionPrompt", "passkey"]
  );
  assert.equal(model.sections.every(section => section.readOnly), true);

  const native = model.sectionById.get("nativeMessaging");
  assert.equal(native.status, "missing");
  assert.deepEqual(native.rows[0], {
    id: "nativeMessaging-status",
    kind: "status",
    label: "Status",
    value: "missing",
    status: "missing",
    readOnly: true,
  });

  const passkey = model.sectionById.get("passkey");
  assert.equal(passkey.status, "blocked");
  assert.ok(passkey.rows.some(row => row.id === "passkey-missing-steps"));
  assert.ok(passkey.rows.some(row => row.id === "passkey-blocked-reasons"));
});

test("getExtensionCompatibilitySummary counts blocked, warning, missing, and ok sections", () => {
  const model = buildExtensionCompatibilitySettingsModel({
    status: "warning",
    nativeMessaging: { status: "ok" },
    permissionPrompt: { status: "warning", warnings: ["Prompt is not visible"] },
    passkey: { status: "blocked", missingSteps: [], blockedReasons: [] },
  });

  assert.equal(model.status, "blocked");
  assert.deepEqual(getExtensionCompatibilitySummary(model), {
    status: "blocked",
    sectionCount: 3,
    okCount: 1,
    warningCount: 1,
    blockedCount: 1,
    missingCount: 0,
  });
});

test("createExtensionCompatibilityExportAction keeps sanitized diagnostics only", () => {
  const report = buildExtensionCompatibilityReport({
    nativeMessaging: {
      status: "ok",
      selected: { source: "zen-user", path: "<home>/.zen/native-host.json" },
      manifest: {
        name: "example",
        path: "native-host",
        allowedExtensionsCount: 1,
      },
    },
    permissionPrompt: {
      visible: true,
      actionable: true,
      origin: "moz-extension://abc/",
      permissions: ["nativeMessaging"],
    },
    passkeyFlow: {
      extensionInstalled: true,
      webauthnAvailable: true,
      nativeMessagingStatus: "ok",
      permissionPrompt: {
        visible: true,
        actionable: true,
        origin: "moz-extension://abc/",
        permissions: ["nativeMessaging"],
      },
      observedSteps: ["setup", "registration", "assertion", "user-verification"],
    },
  });

  const action = createExtensionCompatibilityExportAction(report);

  assert.equal(action.id, "copy-sanitized-extension-compatibility-diagnostics");
  assert.equal(action.readOnly, true);
  assert.equal(action.l10nId, "zen-compatibility-diagnostics-export-copy");
  assert.equal(JSON.stringify(action.payload).includes("moz-extension://abc"), false);
  assert.equal(action.payload.permissionPrompt.origin, "moz-extension://<redacted>");
});
