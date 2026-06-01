import assert from "node:assert/strict";
import test from "node:test";

import {
  buildThemeSettingsModel,
  resolveThemeControlStates,
  searchThemeSettings,
  validateThemeSettingsModel,
} from "../../src/zen/common/modules/ZenThemeSettingsModel.mjs";

test("buildThemeSettingsModel groups controls by inheritance scope", () => {
  const model = buildThemeSettingsModel();
  const scopeIds = model.sections.map(section => section.scope);

  assert.deepEqual(scopeIds, [
    "global",
    "workspace",
    "site-boost",
    "compact-mode",
    "accessibility",
    "ai",
  ]);

  const controlsByScope = Object.fromEntries(
    model.sections.map(section => [
      section.scope,
      section.controls.map(control => control.id),
    ])
  );

  assert.ok(controlsByScope.global.includes("zen-theme-accent-color"));
  assert.ok(controlsByScope.workspace.includes("zen-workspace-switch-animation"));
  assert.ok(controlsByScope["site-boost"].includes("zen-boosts-enabled"));
  assert.ok(controlsByScope["compact-mode"].includes("zen-compact-toolbar-flash"));
  assert.ok(controlsByScope.accessibility.includes("zen-theme-use-system-colors"));
});

test("theme controls carry prefs, explanations, accessibility notes, and search terms", () => {
  const model = buildThemeSettingsModel();

  for (const control of model.controls) {
    assert.equal(typeof control.pref, "string", `${control.id} has a pref`);
    assert.ok(control.pref.length > 0, `${control.id} has a non-empty pref`);
    assert.equal(
      typeof control.description,
      "string",
      `${control.id} has explanatory copy`
    );
    assert.ok(
      control.accessibilityNotes.length > 0,
      `${control.id} carries accessibility notes`
    );
    assert.ok(
      control.searchTerms.includes(control.scope),
      `${control.id} is searchable by scope`
    );
  }

  assert.equal(
    model.controlById.get("zen-theme-disable-lightweight").pref,
    "zen.theme.disable-lightweight"
  );
  assert.equal(
    model.controlById.get("zen-compact-toolbar-flash").dependsOn.pref,
    "zen.view.compact.show-sidebar-and-toolbar-on-hover"
  );
});

test("reduced motion disables animated preview controls without hiding them", () => {
  const model = buildThemeSettingsModel();
  const states = resolveThemeControlStates(model, {
    prefs: {
      "zen.view.compact.animate-sidebar": true,
      "zen.workspaces.switch-animation-duration": 200,
    },
    reducedMotion: true,
  });

  const compactAnimation = states.get("zen-compact-animate-sidebar");
  const workspaceAnimation = states.get("zen-workspace-switch-animation");

  assert.equal(compactAnimation.visible, true);
  assert.equal(compactAnimation.motionDisabled, true);
  assert.equal(compactAnimation.effectiveValue, false);
  assert.equal(workspaceAnimation.visible, true);
  assert.equal(workspaceAnimation.motionDisabled, true);
  assert.equal(workspaceAnimation.effectiveValue, 0);
});

test("AI controls are visible in a category and searchable by AI terms", () => {
  const model = buildThemeSettingsModel();
  const aiSection = model.sections.find(section => section.scope === "ai");

  assert.ok(aiSection);
  assert.equal(aiSection.category, "panePrivacy");
  assert.ok(aiSection.controls.length >= 3);
  assert.ok(aiSection.controls.every(control => control.visibleInCategory));

  const results = searchThemeSettings("link preview key points", { model });
  assert.deepEqual(
    results.map(result => result.id),
    ["zen-ai-link-preview-key-points"]
  );
});

test("validateThemeSettingsModel rejects duplicate ids and invalid scopes", () => {
  const model = buildThemeSettingsModel({
    controls: [
      {
        id: "duplicate-control",
        scope: "global",
        label: "One",
        description: "First duplicate",
        pref: "zen.theme.accent-color",
        accessibilityNotes: ["Keyboard reachable"],
        searchTerms: ["theme"],
      },
      {
        id: "duplicate-control",
        scope: "mystery",
        label: "Two",
        description: "Second duplicate",
        pref: "zen.theme.disable-lightweight",
        accessibilityNotes: ["Keyboard reachable"],
        searchTerms: ["theme"],
      },
    ],
  });

  assert.deepEqual(validateThemeSettingsModel(model), [
    "Duplicate theme settings control id: duplicate-control",
    "Unknown theme settings scope for duplicate-control: mystery",
  ]);
});
