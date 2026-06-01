// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

import { createSanitizedPrivacyExport } from "./ZenPrivacyDiagnostics.mjs";

export const PRIVACY_DIAGNOSTIC_PREFS = [
  "toolkit.telemetry.enabled",
  "toolkit.telemetry.unified",
  "toolkit.telemetry.archive.enabled",
  "browser.newtabpage.activity-stream.telemetry",
  "network.trr.mode",
  "privacy.globalprivacycontrol.enabled",
  "privacy.userContext.enabled",
  "privacy.userContext.ui.enabled",
];

export const PRIVACY_DIAGNOSTICS_SETTINGS_SECTIONS = [
  {
    id: "telemetry",
    l10nId: "zen-privacy-diagnostics-telemetry",
    descriptionL10nId: "zen-privacy-diagnostics-telemetry-description",
  },
  {
    id: "dnsOverHttps",
    l10nId: "zen-privacy-diagnostics-doh",
    descriptionL10nId: "zen-privacy-diagnostics-doh-description",
  },
  {
    id: "trackingProtection",
    l10nId: "zen-privacy-diagnostics-tracking-protection",
    descriptionL10nId: "zen-privacy-diagnostics-tracking-protection-description",
  },
  {
    id: "certificates",
    l10nId: "zen-privacy-diagnostics-certificates",
    descriptionL10nId: "zen-privacy-diagnostics-certificates-description",
  },
  {
    id: "localhostExceptions",
    l10nId: "zen-privacy-diagnostics-localhost-exceptions",
    descriptionL10nId: "zen-privacy-diagnostics-localhost-exceptions-description",
  },
  {
    id: "containers",
    l10nId: "zen-privacy-diagnostics-containers",
    descriptionL10nId: "zen-privacy-diagnostics-containers-description",
  },
];

function rowStatusFromPref(pref) {
  if (pref.matchesExpected === false) {
    return "warning";
  }
  if (pref.matchesExpected === null) {
    return "unknown";
  }
  return "ok";
}

function preferenceRow(pref) {
  return {
    id: pref.name,
    kind: "preference",
    name: pref.name,
    value: pref.value,
    expectedValue: pref.expectedValue,
    status: rowStatusFromPref(pref),
    locked: Boolean(pref.locked),
    readOnly: true,
  };
}

function prefRows(section) {
  if (Array.isArray(section?.prefs)) {
    return section.prefs.map(preferenceRow);
  }
  if (section?.pref) {
    return [preferenceRow(section.pref)];
  }
  return [];
}

function certificateRows(section) {
  return [
    {
      id: "certificate-auth-available",
      kind: "availability",
      name: "certificateAuthAvailable",
      value: Boolean(section?.certificateAuthAvailable),
      status: section?.certificateAuthAvailable ? "ok" : "warning",
      locked: false,
      readOnly: true,
    },
  ];
}

function localhostRows(section) {
  return (section?.exceptions ?? []).map((value, index) => ({
    id: `localhostExceptions-${index}`,
    kind: "origin",
    value,
    status: "ok",
    locked: false,
    readOnly: true,
  }));
}

function rowsForSection(id, diagnostics) {
  const section = diagnostics?.[id];
  if (id === "certificates") {
    return certificateRows(section);
  }
  if (id === "localhostExceptions") {
    return localhostRows(section);
  }
  return prefRows(section);
}

function resolveSectionStatus(section, rows) {
  if (section?.status === "warning") {
    return "warning";
  }
  if (rows.some(row => row.status === "warning")) {
    return "warning";
  }
  if (rows.some(row => row.status === "unknown")) {
    return "unknown";
  }
  return "ok";
}

export function buildPrivacyDiagnosticsSettingsModel(
  diagnostics,
  { sections = PRIVACY_DIAGNOSTICS_SETTINGS_SECTIONS } = {}
) {
  const normalizedSections = sections.map(sectionDefinition => {
    const rows = rowsForSection(sectionDefinition.id, diagnostics);
    const status = resolveSectionStatus(diagnostics?.[sectionDefinition.id], rows);
    return {
      ...sectionDefinition,
      status,
      readOnly: true,
      rows,
    };
  });

  return {
    readOnly: true,
    generatedAt: diagnostics?.generatedAt ?? null,
    sections: normalizedSections,
    sectionById: new Map(
      normalizedSections.map(section => [section.id, section])
    ),
  };
}

export function getPrivacyDiagnosticsSummary(model) {
  const counts = model.sections.reduce(
    (summary, section) => {
      summary.sectionCount += 1;
      if (section.status === "warning") {
        summary.warningCount += 1;
      } else if (section.status === "unknown") {
        summary.unknownCount += 1;
      } else {
        summary.okCount += 1;
      }
      return summary;
    },
    { okCount: 0, warningCount: 0, unknownCount: 0, sectionCount: 0 }
  );

  return {
    status:
      counts.warningCount > 0 || counts.unknownCount > 0 ? "warning" : "ok",
    ...counts,
  };
}

export function createPrivacyDiagnosticsExportAction(diagnostics) {
  return {
    id: "copy-sanitized-privacy-diagnostics",
    l10nId: "zen-privacy-diagnostics-export-copy",
    readOnly: true,
    mimeType: "application/json",
    filename: "zen-privacy-diagnostics.json",
    payload: createSanitizedPrivacyExport(diagnostics),
  };
}
