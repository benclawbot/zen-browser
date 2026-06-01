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

test("extension compatibility diagnostics settings pane is registered and packaged", () => {
  const preferencesXhtmlPatch = readRepoFile(
    "src/browser/components/preferences/preferences-xhtml.patch"
  );
  const preferencesJsPatch = readRepoFile(
    "src/browser/components/preferences/preferences-js.patch"
  );
  const zenSettings = readRepoFile("src/browser/components/preferences/zen-settings.js");
  const commonJar = readRepoFile("src/zen/common/jar.inc.mn");

  assert.match(preferencesXhtmlPatch, /id="category-zen-extension-compatibility"/);
  assert.match(preferencesXhtmlPatch, /view="paneZenExtensionCompatibility"/);
  assert.match(
    preferencesXhtmlPatch,
    /#include zenExtensionCompatibilityDiagnostics\.inc\.xhtml/
  );
  assert.match(
    preferencesJsPatch,
    /register_module\("paneZenExtensionCompatibility", gZenExtensionCompatibilitySettings\)/
  );
  assert.match(zenSettings, /ZenExtensionCompatibilityDiagnostics\.mjs/);
  assert.match(zenSettings, /ZenExtensionCompatibilitySettingsModel\.mjs/);
  assert.match(zenSettings, /var gZenExtensionCompatibilitySettings = /);
  assert.match(commonJar, /ZenExtensionCompatibilitySettingsModel\.mjs/);
});

test("extension compatibility diagnostics include has read-only sections and export action", () => {
  const include = readRepoFile(
    "src/browser/components/preferences/zenExtensionCompatibilityDiagnostics.inc.xhtml"
  );
  const l10n = readRepoFile("locales/en-US/browser/browser/preferences/zen-preferences.ftl");

  assert.match(include, /template-paneZenExtensionCompatibility/);
  assert.match(include, /zenExtensionCompatibilityList/);
  assert.match(include, /zenExtensionCompatibilityExport/);
  assert.match(
    include,
    /data-l10n-id="zen-compatibility-diagnostics-read-only"/
  );

  for (const key of [
    "pane-zen-extension-compatibility-title",
    "zen-compatibility-diagnostics-header",
    "zen-compatibility-diagnostics-description",
    "zen-compatibility-diagnostics-read-only",
    "zen-compatibility-diagnostics-export-copy",
    "zen-compatibility-diagnostics-native-messaging",
    "zen-compatibility-diagnostics-permission-prompt",
    "zen-compatibility-diagnostics-passkey",
  ]) {
    assert.match(l10n, new RegExp(`^${key} =`, "m"));
  }
});

