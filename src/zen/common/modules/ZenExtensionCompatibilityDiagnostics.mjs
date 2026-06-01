// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

const REQUIRED_PASSKEY_STEPS = [
  "setup",
  "registration",
  "assertion",
  "user-verification",
];

function extensionOriginIsValid(origin) {
  return typeof origin === "string" && origin.startsWith("moz-extension://");
}

function redactExtensionOrigin(origin) {
  if (!extensionOriginIsValid(origin)) {
    return origin ?? "";
  }
  return "moz-extension://<redacted>";
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

export function diagnoseExtensionPermissionPrompt(prompt = {}) {
  const warnings = [];
  const blockedReasons = [];

  if (!prompt.visible) {
    warnings.push("Permission prompt is not visible to the user");
  }
  if (!prompt.primaryActionVisible) {
    blockedReasons.push("primary-action-missing");
  }
  if (!extensionOriginIsValid(prompt.origin)) {
    blockedReasons.push("non-extension-origin");
  }
  if (prompt.securityBypassed) {
    blockedReasons.push("security-bypassed");
  }

  return {
    status: blockedReasons.length ? "blocked" : warnings.length ? "warning" : "ok",
    warnings,
    blockedReasons,
  };
}

export function sanitizeExtensionPermissionRequest(request = {}) {
  return {
    extensionId: request.extensionId ? "<redacted>" : "",
    extensionName: request.extensionName ?? "",
    origin: redactExtensionOrigin(request.origin),
    permissions: [...(request.permissions ?? [])],
    optionalPermissions: [...(request.optionalPermissions ?? [])],
  };
}

function nativeStatusFromInput(nativeMessagingStatus) {
  if (typeof nativeMessagingStatus === "string") {
    return nativeMessagingStatus;
  }
  return nativeMessagingStatus?.status ?? "unknown";
}

export function diagnosePasskeyExtensionFlow({
  extensionInstalled = false,
  webauthnAvailable = false,
  nativeMessagingStatus = "unknown",
  permissionPrompt = {},
  observedSteps = [],
} = {}) {
  const permissionDiagnostics =
    diagnoseExtensionPermissionPrompt(permissionPrompt);
  const observed = new Set(observedSteps);
  const missingSteps = REQUIRED_PASSKEY_STEPS.filter(step => !observed.has(step));
  const blockedReasons = [];

  if (!extensionInstalled) {
    blockedReasons.push("extension-not-installed");
  }
  if (!webauthnAvailable) {
    blockedReasons.push("webauthn-unavailable");
  }
  if (nativeStatusFromInput(nativeMessagingStatus) !== "ok") {
    blockedReasons.push("native-messaging-missing");
  }
  blockedReasons.push(...permissionDiagnostics.blockedReasons);

  const status =
    blockedReasons.length > 0
      ? "blocked"
      : missingSteps.length > 0 || permissionDiagnostics.status === "warning"
        ? "warning"
        : "ok";

  return {
    status,
    missingSteps,
    blockedReasons: unique(blockedReasons),
    permissionPrompt: permissionDiagnostics,
  };
}

function aggregateStatus(statuses) {
  if (statuses.includes("blocked") || statuses.includes("missing")) {
    return "blocked";
  }
  if (statuses.includes("warning") || statuses.includes("unknown")) {
    return "warning";
  }
  return "ok";
}

export function buildExtensionCompatibilityReport({
  nativeMessaging = { status: "unknown" },
  permissionPrompt = {},
  passkeyFlow = {},
} = {}) {
  const permissionDiagnostics =
    diagnoseExtensionPermissionPrompt(permissionPrompt);
  const sanitizedPermissionRequest =
    sanitizeExtensionPermissionRequest(permissionPrompt);
  const passkeyPermissionPrompt =
    passkeyFlow.permissionPrompt ?? permissionPrompt;
  const passkeyDiagnostics = diagnosePasskeyExtensionFlow({
    ...passkeyFlow,
    nativeMessagingStatus: passkeyFlow.nativeMessagingStatus ?? nativeMessaging,
    permissionPrompt: passkeyPermissionPrompt,
  });

  return {
    status: aggregateStatus([
      nativeMessaging.status ?? "unknown",
      permissionDiagnostics.status,
      passkeyDiagnostics.status,
    ]),
    nativeMessaging,
    permissionPrompt: {
      ...permissionDiagnostics,
      ...sanitizedPermissionRequest,
    },
    passkey: {
      ...passkeyDiagnostics,
      permissionPrompt: {
        ...passkeyDiagnostics.permissionPrompt,
        ...sanitizeExtensionPermissionRequest(passkeyPermissionPrompt),
      },
    },
  };
}
