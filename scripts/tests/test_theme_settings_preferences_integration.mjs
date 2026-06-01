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

test("theme settings preferences renderer is packaged and consumed by settings UI", () => {
  const packageJson = JSON.parse(readRepoFile("package.json"));
  const commonJar = readRepoFile("src/zen/common/jar.inc.mn");
  const zenSettings = readRepoFile("src/browser/components/preferences/zen-settings.js");

  assert.equal(
    packageJson.scripts["test:theme-settings-preferences"],
    "node --test scripts/tests/test_theme_settings_preferences_model.mjs"
  );
  assert.match(commonJar, /ZenThemeSettingsPreferencesModel\.mjs/);
  assert.match(zenSettings, /ZenThemeSettingsPreferencesModel\.mjs/);
  assert.match(zenSettings, /buildThemeSettingsPreferencesModel/);
  assert.match(zenSettings, /_buildThemeSettingsPreferencesModel/);
});
