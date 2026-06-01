import assert from "node:assert/strict";
import test from "node:test";

import {
  buildExtensionCompatibilityReport,
  diagnoseExtensionPermissionPrompt,
  diagnosePasskeyExtensionFlow,
  sanitizeExtensionPermissionRequest,
} from "../../src/zen/common/modules/ZenExtensionCompatibilityDiagnostics.mjs";

test("diagnoseExtensionPermissionPrompt requires a visible, actionable, secure prompt", () => {
  assert.deepEqual(
    diagnoseExtensionPermissionPrompt({
      visible: true,
      primaryActionVisible: true,
      secondaryActionVisible: true,
      origin: "moz-extension://abc/",
      permissions: ["nativeMessaging", "tabs"],
    }),
    {
      status: "ok",
      warnings: [],
      blockedReasons: [],
    }
  );

  assert.deepEqual(
    diagnoseExtensionPermissionPrompt({
      visible: false,
      primaryActionVisible: false,
      secondaryActionVisible: true,
      origin: "https://example.com/",
      permissions: [],
      securityBypassed: true,
    }),
    {
      status: "blocked",
      warnings: ["Permission prompt is not visible to the user"],
      blockedReasons: [
        "primary-action-missing",
        "non-extension-origin",
        "security-bypassed",
      ],
    }
  );
});

test("sanitizeExtensionPermissionRequest redacts extension identifiers but keeps compatibility metadata", () => {
  assert.deepEqual(
    sanitizeExtensionPermissionRequest({
      extensionId: "passkeys@example.test",
      extensionName: "Example Passkeys",
      origin: "moz-extension://550e8400-e29b-41d4-a716-446655440000/prompt.html",
      permissions: ["nativeMessaging", "webRequest"],
      optionalPermissions: ["tabs"],
    }),
    {
      extensionId: "<redacted>",
      extensionName: "Example Passkeys",
      origin: "moz-extension://<redacted>",
      permissions: ["nativeMessaging", "webRequest"],
      optionalPermissions: ["tabs"],
    }
  );
});

test("diagnosePasskeyExtensionFlow covers setup, registration, assertion, and user verification", () => {
  const diagnostics = diagnosePasskeyExtensionFlow({
    extensionInstalled: true,
    webauthnAvailable: true,
    nativeMessagingStatus: "ok",
    permissionPrompt: {
      visible: true,
      primaryActionVisible: true,
      secondaryActionVisible: true,
      origin: "moz-extension://abc/",
      permissions: ["nativeMessaging"],
    },
    observedSteps: ["setup", "registration", "assertion", "user-verification"],
  });

  assert.equal(diagnostics.status, "ok");
  assert.deepEqual(diagnostics.missingSteps, []);
  assert.equal(diagnostics.permissionPrompt.status, "ok");
});

test("diagnosePasskeyExtensionFlow reports practical blockers without weakening security", () => {
  const diagnostics = diagnosePasskeyExtensionFlow({
    extensionInstalled: true,
    webauthnAvailable: false,
    nativeMessagingStatus: "missing",
    permissionPrompt: {
      visible: true,
      primaryActionVisible: true,
      secondaryActionVisible: true,
      origin: "moz-extension://abc/",
      permissions: ["nativeMessaging"],
      securityBypassed: true,
    },
    observedSteps: ["setup"],
  });

  assert.equal(diagnostics.status, "blocked");
  assert.deepEqual(diagnostics.missingSteps, [
    "registration",
    "assertion",
    "user-verification",
  ]);
  assert.ok(diagnostics.blockedReasons.includes("webauthn-unavailable"));
  assert.ok(diagnostics.blockedReasons.includes("native-messaging-missing"));
  assert.ok(diagnostics.blockedReasons.includes("security-bypassed"));
});

test("buildExtensionCompatibilityReport combines native messaging, permission, and passkey diagnostics", () => {
  const report = buildExtensionCompatibilityReport({
    nativeMessaging: { status: "ok", selected: { source: "zen-user" } },
    permissionPrompt: {
      visible: true,
      primaryActionVisible: true,
      secondaryActionVisible: true,
      origin: "moz-extension://abc/",
      permissions: ["nativeMessaging"],
    },
    passkeyFlow: {
      extensionInstalled: true,
      webauthnAvailable: true,
      observedSteps: ["setup", "registration", "assertion", "user-verification"],
    },
  });

  assert.equal(report.status, "ok");
  assert.equal(report.nativeMessaging.status, "ok");
  assert.equal(report.permissionPrompt.status, "ok");
  assert.equal(report.passkey.status, "ok");
});
