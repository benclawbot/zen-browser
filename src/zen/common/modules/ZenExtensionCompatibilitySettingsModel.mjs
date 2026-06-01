// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

import { sanitizeExtensionPermissionRequest } from "./ZenExtensionCompatibilityDiagnostics.mjs";
import {
  redactNativeHostPath,
  sanitizeNativeMessagingManifest,
} from "./ZenNativeMessagingDiagnostics.mjs";

export const EXTENSION_COMPATIBILITY_SETTINGS_SECTIONS = [
  {
    id: "nativeMessaging",
    l10nId: "zen-compatibility-diagnostics-native-messaging",
    descriptionL10nId:
      "zen-compatibility-diagnostics-native-messaging-description",
  },
  {
    id: "permissionPrompt",
    l10nId: "zen-compatibility-diagnostics-permission-prompt",
    descriptionL10nId:
      "zen-compatibility-diagnostics-permission-prompt-description",
  },
  {
    id: "passkey",
    l10nId: "zen-compatibility-diagnostics-passkey",
    descriptionL10nId: "zen-compatibility-diagnostics-passkey-description",
  },
];

function asList(value) {
  return Array.isArray(value) ? value.filter(Boolean) : [];
}

function stringListRow(id, label, values, status = "ok") {
  return {
    id,
    kind: "list",
    label,
    value: asList(values),
    status,
    readOnly: true,
  };
}

function statusRow(sectionId, status = "unknown") {
  return {
    id: `${sectionId}-status`,
    kind: "status",
    label: "Status",
    value: status,
    status,
    readOnly: true,
  };
}

function valueRow(sectionId, name, label, value, status = "ok") {
  return {
    id: `${sectionId}-${name}`,
    kind: "value",
    label,
    value,
    status,
    readOnly: true,
  };
}

function booleanStatus(value) {
  return value ? "ok" : "warning";
}

function redactedCandidate(candidate) {
  if (!candidate) {
    return null;
  }
  const path = candidate.path?.startsWith("<home>")
    ? candidate.path
    : redactNativeHostPath(candidate.path);
  return {
    source: candidate.source ?? "",
    path,
    exists: Boolean(candidate.exists),
  };
}

function redactedManifest(manifest) {
  if (!manifest) {
    return null;
  }
  if ("allowedExtensionsCount" in manifest) {
    return {
      name: manifest.name ?? "",
      description: manifest.description ?? "",
      path: redactNativeHostPath(manifest.path),
      type: manifest.type ?? "",
      allowedExtensionsCount: manifest.allowedExtensionsCount ?? 0,
    };
  }
  return sanitizeNativeMessagingManifest(manifest);
}

function nativeMessagingRows(section = {}) {
  const rows = [statusRow("nativeMessaging", section.status ?? "unknown")];
  if (section.selected) {
    rows.push(
      valueRow(
        "nativeMessaging",
        "selected-source",
        "Selected source",
        section.selected.source ?? "",
        "ok"
      )
    );
  }
  if (section.manifest) {
    rows.push(
      valueRow(
        "nativeMessaging",
        "manifest",
        "Manifest",
        redactedManifest(section.manifest),
        section.manifest.name ? "ok" : "warning"
      )
    );
  }
  if (Array.isArray(section.candidates)) {
    rows.push(
      valueRow(
        "nativeMessaging",
        "candidate-count",
        "Candidate count",
        section.candidates.length,
        section.selected ? "ok" : "warning"
      )
    );
  }
  return rows;
}

function permissionPromptRows(section = {}) {
  const rows = [statusRow("permissionPrompt", section.status ?? "unknown")];
  if (typeof section.visible === "boolean") {
    rows.push(
      valueRow(
        "permissionPrompt",
        "visible",
        "Visible",
        section.visible,
        booleanStatus(section.visible)
      )
    );
  }
  if (typeof section.actionable === "boolean") {
    rows.push(
      valueRow(
        "permissionPrompt",
        "actionable",
        "Actionable",
        section.actionable,
        booleanStatus(section.actionable)
      )
    );
  }
  if (section.origin) {
    rows.push(
      valueRow("permissionPrompt", "origin", "Origin", section.origin, "ok")
    );
  }
  if (asList(section.permissions).length) {
    rows.push(
      stringListRow(
        "permissionPrompt-permissions",
        "Permissions",
        section.permissions
      )
    );
  }
  if (asList(section.warnings).length) {
    rows.push(
      stringListRow(
        "permissionPrompt-warnings",
        "Warnings",
        section.warnings,
        "warning"
      )
    );
  }
  if (asList(section.blockedReasons).length) {
    rows.push(
      stringListRow(
        "permissionPrompt-blocked-reasons",
        "Blocked reasons",
        section.blockedReasons,
        "blocked"
      )
    );
  }
  return rows;
}

function passkeyRows(section = {}) {
  const rows = [statusRow("passkey", section.status ?? "unknown")];
  if (typeof section.extensionInstalled === "boolean") {
    rows.push(
      valueRow(
        "passkey",
        "extension-installed",
        "Extension installed",
        section.extensionInstalled,
        booleanStatus(section.extensionInstalled)
      )
    );
  }
  if (typeof section.webauthnAvailable === "boolean") {
    rows.push(
      valueRow(
        "passkey",
        "webauthn-available",
        "WebAuthn available",
        section.webauthnAvailable,
        booleanStatus(section.webauthnAvailable)
      )
    );
  }
  if (asList(section.missingSteps).length) {
    rows.push(
      stringListRow(
        "passkey-missing-steps",
        "Missing steps",
        section.missingSteps,
        "warning"
      )
    );
  }
  if (asList(section.blockedReasons).length) {
    rows.push(
      stringListRow(
        "passkey-blocked-reasons",
        "Blocked reasons",
        section.blockedReasons,
        "blocked"
      )
    );
  }
  return rows;
}

function rowsForSection(id, report) {
  if (id === "nativeMessaging") {
    return nativeMessagingRows(report?.nativeMessaging);
  }
  if (id === "permissionPrompt") {
    return permissionPromptRows(report?.permissionPrompt);
  }
  if (id === "passkey") {
    return passkeyRows(report?.passkey);
  }
  return [];
}

function statusFromRows(rows) {
  const statuses = rows.map(row => row.status);
  if (statuses.includes("blocked")) {
    return "blocked";
  }
  if (statuses.includes("missing")) {
    return "missing";
  }
  if (statuses.includes("warning") || statuses.includes("unknown")) {
    return "warning";
  }
  return "ok";
}

function aggregateStatus(statuses) {
  if (statuses.includes("blocked")) {
    return "blocked";
  }
  if (statuses.includes("missing")) {
    return "missing";
  }
  if (statuses.includes("warning") || statuses.includes("unknown")) {
    return "warning";
  }
  return "ok";
}

function sectionStatus(id, report, rows) {
  const status = report?.[id]?.status;
  if (status) {
    return status;
  }
  return statusFromRows(rows);
}

export function buildExtensionCompatibilitySettingsModel(
  report = {},
  { sections = EXTENSION_COMPATIBILITY_SETTINGS_SECTIONS } = {}
) {
  const normalizedSections = sections.map(sectionDefinition => {
    const rows = rowsForSection(sectionDefinition.id, report);
    return {
      ...sectionDefinition,
      status: sectionStatus(sectionDefinition.id, report, rows),
      readOnly: true,
      rows,
    };
  });

  const summary = getExtensionCompatibilitySummary({
    sections: normalizedSections,
  });

  return {
    readOnly: true,
    status: aggregateStatus([report.status ?? "unknown", summary.status]),
    generatedAt: report.generatedAt ?? null,
    sections: normalizedSections,
    sectionById: new Map(
      normalizedSections.map(section => [section.id, section])
    ),
  };
}

export function getExtensionCompatibilitySummary(model) {
  const counts = model.sections.reduce(
    (summary, section) => {
      summary.sectionCount += 1;
      if (section.status === "blocked") {
        summary.blockedCount += 1;
      } else if (section.status === "missing") {
        summary.missingCount += 1;
      } else if (section.status === "warning" || section.status === "unknown") {
        summary.warningCount += 1;
      } else {
        summary.okCount += 1;
      }
      return summary;
    },
    {
      okCount: 0,
      warningCount: 0,
      blockedCount: 0,
      missingCount: 0,
      sectionCount: 0,
    }
  );

  return {
    status:
      counts.blockedCount > 0
        ? "blocked"
        : counts.missingCount > 0
          ? "missing"
          : counts.warningCount > 0
            ? "warning"
            : "ok",
    ...counts,
  };
}

function sanitizePermissionDiagnostics(permissionPrompt = {}) {
  return {
    ...permissionPrompt,
    ...sanitizeExtensionPermissionRequest(permissionPrompt),
  };
}

function sanitizeNativeMessagingDiagnostics(nativeMessaging = {}) {
  return {
    status: nativeMessaging.status ?? "unknown",
    hostName: nativeMessaging.hostName ?? "",
    platform: nativeMessaging.platform ?? "",
    selected: redactedCandidate(nativeMessaging.selected),
    candidates: Array.isArray(nativeMessaging.candidates)
      ? nativeMessaging.candidates.map(redactedCandidate)
      : [],
    manifest: redactedManifest(nativeMessaging.manifest),
  };
}

export function createExtensionCompatibilityExportAction(report = {}) {
  return {
    id: "copy-sanitized-extension-compatibility-diagnostics",
    l10nId: "zen-compatibility-diagnostics-export-copy",
    readOnly: true,
    mimeType: "application/json",
    filename: "zen-extension-compatibility-diagnostics.json",
    payload: {
      status: report.status ?? "unknown",
      nativeMessaging: sanitizeNativeMessagingDiagnostics(
        report.nativeMessaging
      ),
      permissionPrompt: sanitizePermissionDiagnostics(report.permissionPrompt),
      passkey: {
        ...(report.passkey ?? {}),
        permissionPrompt: sanitizePermissionDiagnostics(
          report.passkey?.permissionPrompt
        ),
      },
    },
  };
}
