/* Any copyright is dedicated to the Public Domain.
   https://creativecommons.org/publicdomain/zero/1.0/ */

"use strict";

const { buildExtensionCompatibilityReport } = ChromeUtils.importESModule(
  "chrome://browser/content/zen-components/ZenExtensionCompatibilityDiagnostics.mjs"
);
const { createExtensionCompatibilityExportAction } = ChromeUtils.importESModule(
  "chrome://browser/content/zen-components/ZenExtensionCompatibilitySettingsModel.mjs"
);

add_task(function test_extension_prompt_and_passkey_flow_export_is_sanitized() {
  const report = buildExtensionCompatibilityReport({
    nativeMessaging: { status: "ok", selected: { source: "zen-user" } },
    permissionPrompt: {
      visible: true,
      primaryActionVisible: true,
      secondaryActionVisible: true,
      origin: "moz-extension://abc/prompt.html",
      permissions: ["nativeMessaging"],
    },
    passkeyFlow: {
      extensionInstalled: true,
      webauthnAvailable: true,
      nativeMessagingStatus: "ok",
      observedSteps: ["setup", "registration", "assertion", "user-verification"],
    },
  });
  const action = createExtensionCompatibilityExportAction(report);

  Assert.equal(report.status, "ok", "compatible extension flow should pass");
  Assert.equal(
    action.payload.permissionPrompt.origin,
    "moz-extension://<redacted>",
    "export should redact extension origins"
  );
  Assert.equal(
    JSON.stringify(action.payload).includes("moz-extension://abc"),
    false,
    "export should not leak raw extension ids"
  );
});

