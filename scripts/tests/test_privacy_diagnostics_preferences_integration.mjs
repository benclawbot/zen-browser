import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

function readRepoFile(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), "utf8");
}

test("privacy diagnostics settings pane is registered and packaged", () => {
  const preferencesXhtmlPatch = readRepoFile(
    "src/browser/components/preferences/preferences-xhtml.patch"
  );
  const preferencesJsPatch = readRepoFile(
    "src/browser/components/preferences/preferences-js.patch"
  );
  const zenSettings = readRepoFile("src/browser/components/preferences/zen-settings.js");
  const commonJar = readRepoFile("src/zen/common/jar.inc.mn");

  assert.match(preferencesXhtmlPatch, /id="category-zen-privacy-diagnostics"/);
  assert.match(preferencesXhtmlPatch, /view="paneZenPrivacyDiagnostics"/);
  assert.match(preferencesXhtmlPatch, /#include zenPrivacyDiagnostics\.inc\.xhtml/);
  assert.match(
    preferencesJsPatch,
    /register_module\("paneZenPrivacyDiagnostics", gZenPrivacyDiagnosticsSettings\)/
  );
  assert.match(
    zenSettings,
    /ZenPrivacyDiagnosticsSettingsModel\.mjs/
  );
  assert.match(zenSettings, /var gZenPrivacyDiagnosticsSettings = /);
  assert.match(commonJar, /ZenPrivacyDiagnosticsSettingsModel\.mjs/);
});

test("privacy diagnostics include has read-only containers and export action", () => {
  const include = readRepoFile(
    "src/browser/components/preferences/zenPrivacyDiagnostics.inc.xhtml"
  );
  const l10n = readRepoFile("locales/en-US/browser/browser/preferences/zen-preferences.ftl");

  assert.match(include, /template-paneZenPrivacyDiagnostics/);
  assert.match(include, /zenPrivacyDiagnosticsList/);
  assert.match(include, /zenPrivacyDiagnosticsExport/);
  assert.match(include, /data-l10n-id="zen-privacy-diagnostics-read-only"/);

  for (const key of [
    "pane-zen-privacy-diagnostics-title",
    "zen-privacy-diagnostics-header",
    "zen-privacy-diagnostics-description",
    "zen-privacy-diagnostics-read-only",
    "zen-privacy-diagnostics-export-copy",
  ]) {
    assert.match(l10n, new RegExp(`^${key} =`, "m"));
  }
});
