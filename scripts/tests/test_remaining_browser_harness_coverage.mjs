import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

const remainingBrowserCoverage = [
  {
    area: "workspace sync restore and context menus",
    manifest: "src/zen/tests/window_sync/browser.toml",
    file: "src/zen/tests/window_sync/browser_workspace_sync_restore_context_menu.js",
    tokens: [
      "buildMoveToWorkspaceMenuModel",
      "createMoveToWorkspaceAction",
      "buildWorkspaceRestorePlan",
    ],
  },
  {
    area: "compact mode rendered hover",
    manifest: "src/zen/tests/compact_mode/browser.toml",
    file: "src/zen/tests/compact_mode/browser_compact_mode_rendered_hover.js",
    tokens: ["resolveSidebarState", "zen-has-hover", "data-zen-compact-state"],
  },
  {
    area: "command palette rendered dialog",
    manifest: "src/zen/tests/command_palette/browser.toml",
    file: "src/zen/tests/command_palette/browser_command_palette_rendering.js",
    tokens: ["createCommandPaletteOpenDetail", "role", "listbox"],
  },
  {
    area: "extension permission and passkey compatibility flows",
    manifest: "src/zen/tests/extensions/browser.toml",
    file: "src/zen/tests/extensions/browser_extension_compatibility_flows.js",
    tokens: [
      "buildExtensionCompatibilityReport",
      "createExtensionCompatibilityExportAction",
      "moz-extension://<redacted>",
    ],
  },
  {
    area: "diagnostics preferences rendering",
    manifest: "src/zen/tests/preferences/browser.toml",
    file: "src/zen/tests/preferences/browser_zen_diagnostics_preferences_rendering.js",
    tokens: [
      "zenPrivacyDiagnosticsList",
      "zenExtensionCompatibilityList",
      "zenExtensionCompatibilityExport",
    ],
  },
  {
    area: "onboarding rendered flow",
    manifest: "src/zen/tests/welcome/browser.toml",
    file: "src/zen/tests/welcome/browser_onboarding_rendering.js",
    tokens: [
      "buildOnboardingWelcomeRenderModel",
      "zen-welcome-skip-button",
      "progress",
    ],
  },
  {
    area: "theme settings rendered controls",
    manifest: "src/zen/tests/preferences/browser.toml",
    file: "src/zen/tests/preferences/browser_theme_settings_rendering.js",
    tokens: [
      "buildThemeSettingsPreferencesModel",
      "zenThemeSettings",
      "pref",
    ],
  },
];

function readRepoFile(relativePath) {
  return fs.readFileSync(path.join(repoRoot, relativePath), "utf8");
}

test("remaining browser-harness coverage files are registered", () => {
  for (const coverage of remainingBrowserCoverage) {
    const manifest = readRepoFile(coverage.manifest);
    const fileName = path.basename(coverage.file);
    assert.match(
      manifest,
      new RegExp(`\\["${fileName.replaceAll(".", "\\.")}"\\]`),
      `${coverage.area} should be registered in ${coverage.manifest}`
    );
  }
});

test("remaining browser-harness coverage files target the expected contracts", () => {
  for (const coverage of remainingBrowserCoverage) {
    const source = readRepoFile(coverage.file);
    for (const token of coverage.tokens) {
      assert.match(
        source,
        new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
        `${coverage.area} should cover ${token}`
      );
    }
  }
});

test("remaining browser-harness coverage files parse as JavaScript", () => {
  for (const coverage of remainingBrowserCoverage) {
    const result = spawnSync(
      process.execPath,
      ["--check", coverage.file],
      {
        cwd: repoRoot,
        encoding: "utf8",
      }
    );
    assert.equal(
      result.status,
      0,
      `${coverage.file} should parse: ${result.stderr || result.stdout}`
    );
  }
});
