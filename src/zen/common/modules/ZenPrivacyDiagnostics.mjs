// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

const TELEMETRY_PREFS = [
  "toolkit.telemetry.enabled",
  "toolkit.telemetry.unified",
  "toolkit.telemetry.archive.enabled",
  "browser.newtabpage.activity-stream.telemetry",
];

const DEFAULT_EXPECTATIONS = {
  "toolkit.telemetry.enabled": false,
  "toolkit.telemetry.unified": false,
  "network.trr.mode": 5,
  "privacy.globalprivacycontrol.enabled": true,
  "privacy.userContext.enabled": true,
  "privacy.userContext.ui.enabled": true,
};

function prefValue(prefs, name) {
  if (!prefs || !Object.hasOwn(prefs, name)) {
    return null;
  }
  return prefs[name];
}

export function summarizePref(
  prefs,
  name,
  { expectedValue = DEFAULT_EXPECTATIONS[name], lockedPrefs = new Set() } = {}
) {
  const value = prefValue(prefs, name);
  return {
    name,
    value,
    expectedValue,
    matchesExpected:
      typeof expectedValue === "undefined" || value === null
        ? null
        : value === expectedValue,
    locked: lockedPrefs.has(name),
  };
}

function sectionStatus(prefSummaries) {
  return prefSummaries.every(item => item.matchesExpected !== false)
    ? "ok"
    : "warning";
}

function toLockedSet(lockedPrefs) {
  if (lockedPrefs instanceof Set) {
    return lockedPrefs;
  }
  return new Set(lockedPrefs ?? []);
}

function telemetrySection(prefs, lockedPrefs) {
  const prefsSummary = TELEMETRY_PREFS.map(name =>
    summarizePref(prefs, name, {
      expectedValue:
        Object.hasOwn(DEFAULT_EXPECTATIONS, name) ? DEFAULT_EXPECTATIONS[name] : false,
      lockedPrefs,
    })
  );
  return {
    status: sectionStatus(prefsSummary),
    prefs: prefsSummary,
  };
}

function dnsOverHttpsSection(prefs, lockedPrefs) {
  const pref = summarizePref(prefs, "network.trr.mode", {
    expectedValue: DEFAULT_EXPECTATIONS["network.trr.mode"],
    lockedPrefs,
  });
  return {
    status: pref.matchesExpected === false ? "warning" : "ok",
    pref,
  };
}

function trackingProtectionSection(prefs, lockedPrefs) {
  const globalPrivacyControl = summarizePref(
    prefs,
    "privacy.globalprivacycontrol.enabled",
    {
      expectedValue: true,
      lockedPrefs,
    }
  );
  return {
    status: globalPrivacyControl.matchesExpected === false ? "warning" : "ok",
    prefs: [globalPrivacyControl],
  };
}

function containersSection(prefs, lockedPrefs) {
  const prefsSummary = [
    summarizePref(prefs, "privacy.userContext.enabled", {
      expectedValue: true,
      lockedPrefs,
    }),
    summarizePref(prefs, "privacy.userContext.ui.enabled", {
      expectedValue: true,
      lockedPrefs,
    }),
  ];
  return {
    status: sectionStatus(prefsSummary),
    prefs: prefsSummary,
  };
}

function isLocalhostUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

function localhostExceptions(siteExceptions) {
  return (siteExceptions ?? []).filter(isLocalhostUrl).map(url => {
    const parsed = new URL(url);
    return parsed.origin;
  });
}

export function redactSiteException(value) {
  try {
    const parsed = new URL(value);
    if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
      return parsed.origin;
    }
    return `${parsed.protocol}//<redacted-host>`;
  } catch {
    return "<invalid-url>";
  }
}

export function buildPrivacyDiagnostics({
  prefs = {},
  lockedPrefs = [],
  siteExceptions = [],
  certificateAuthAvailable = true,
  generatedAt = new Date().toISOString(),
} = {}) {
  const lockedSet = toLockedSet(lockedPrefs);
  return {
    generatedAt,
    telemetry: telemetrySection(prefs, lockedSet),
    dnsOverHttps: dnsOverHttpsSection(prefs, lockedSet),
    trackingProtection: trackingProtectionSection(prefs, lockedSet),
    certificates: {
      status: certificateAuthAvailable ? "ok" : "warning",
      certificateAuthAvailable,
    },
    localhostExceptions: {
      status: "ok",
      exceptions: [...new Set(localhostExceptions(siteExceptions))],
    },
    containers: containersSection(prefs, lockedSet),
    siteExceptions: siteExceptions.map(redactSiteException),
  };
}

export function createSanitizedPrivacyExport(diagnostics) {
  return {
    generatedAt: diagnostics.generatedAt,
    telemetry: diagnostics.telemetry,
    dnsOverHttps: diagnostics.dnsOverHttps,
    trackingProtection: diagnostics.trackingProtection,
    certificates: diagnostics.certificates,
    localhostExceptions: diagnostics.localhostExceptions,
    containers: diagnostics.containers,
    siteExceptions: diagnostics.siteExceptions,
  };
}
