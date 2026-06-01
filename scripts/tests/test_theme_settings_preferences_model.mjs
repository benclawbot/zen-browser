import assert from "node:assert/strict";
import test from "node:test";

import {
  buildThemeSettingsPreferencesModel,
  getThemeSettingsPreferencesSummary,
} from "../../src/zen/common/modules/ZenThemeSettingsPreferencesModel.mjs";

test("buildThemeSettingsPreferencesModel preserves theme sections and render controls", () => {
  const preferences = buildThemeSettingsPreferencesModel({
    prefs: {
      "zen.theme.accent-color": "AccentColor",
      "zen.view.compact.show-sidebar-and-toolbar-on-hover": false,
      "zen.view.compact.toolbar-flash-popup": true,
    },
  });

  assert.deepEqual(
    preferences.sections.map(section => section.id),
    [
      "global",
      "workspace",
      "site-boost",
      "compact-mode",
      "accessibility",
      "ai",
    ]
  );
  assert.equal(preferences.sections.every(section => section.controls.length > 0), true);

  const accent = preferences.controlById.get("zen-theme-accent-color");
  assert.equal(accent.component, "text");
  assert.equal(accent.pref, "zen.theme.accent-color");
  assert.equal(accent.value, "AccentColor");
  assert.equal(accent.readOnly, false);

  const compactFlash = preferences.controlById.get("zen-compact-toolbar-flash");
  assert.equal(compactFlash.component, "toggle");
  assert.equal(compactFlash.disabled, true);
  assert.deepEqual(compactFlash.dependsOn, {
    pref: "zen.view.compact.show-sidebar-and-toolbar-on-hover",
    value: true,
    defaultValue: true,
  });
});

test("theme preferences renderer exposes reduced-motion effective state", () => {
  const preferences = buildThemeSettingsPreferencesModel({
    prefs: {
      "zen.workspaces.switch-animation-duration": 250,
      "zen.view.compact.animate-sidebar": true,
    },
    reducedMotion: true,
  });

  const workspaceAnimation = preferences.controlById.get("zen-workspace-switch-animation");
  const compactAnimation = preferences.controlById.get("zen-compact-animate-sidebar");

  assert.equal(workspaceAnimation.component, "number");
  assert.equal(workspaceAnimation.value, 250);
  assert.equal(workspaceAnimation.effectiveValue, 0);
  assert.equal(workspaceAnimation.motionDisabled, true);
  assert.equal(compactAnimation.effectiveValue, false);
  assert.equal(compactAnimation.motionDisabled, true);
});

test("theme preferences renderer returns category-visible search results", () => {
  const preferences = buildThemeSettingsPreferencesModel({
    query: "link preview key points",
  });

  assert.deepEqual(
    preferences.searchResults.map(control => control.id),
    ["zen-ai-link-preview-key-points"]
  );
  assert.equal(preferences.searchResults[0].category, "panePrivacy");
  assert.equal(preferences.searchResults[0].visibleInCategory, true);
});

test("getThemeSettingsPreferencesSummary counts sections and disabled controls", () => {
  const preferences = buildThemeSettingsPreferencesModel({
    prefs: {
      "zen.view.compact.show-sidebar-and-toolbar-on-hover": false,
    },
    reducedMotion: true,
  });

  assert.deepEqual(getThemeSettingsPreferencesSummary(preferences), {
    sectionCount: 6,
    controlCount: 14,
    disabledCount: 1,
    motionDisabledCount: 2,
    searchableControlCount: 14,
  });
});
