// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

export const THEME_SETTING_SCOPES = [
  {
    id: "global",
    label: "Global theme",
    description: "Browser-wide theme preferences that every workspace inherits.",
    category: "paneZenLooks",
    rank: 0,
  },
  {
    id: "workspace",
    label: "Workspace theme",
    description: "Workspace-level behavior that can change how theme choices feel.",
    category: "paneZenWorkspaces",
    rank: 1,
  },
  {
    id: "site-boost",
    label: "Site and Boost styling",
    description: "Per-site styling and Boost behavior layered above the browser theme.",
    category: "paneZenLooks",
    rank: 2,
  },
  {
    id: "compact-mode",
    label: "Compact mode",
    description: "Toolbar and sidebar presentation for the compact browsing layout.",
    category: "paneZenLooks",
    rank: 3,
  },
  {
    id: "accessibility",
    label: "Accessibility",
    description: "Theme controls that affect contrast, motion, and platform colors.",
    category: "paneZenLooks",
    rank: 4,
  },
  {
    id: "ai",
    label: "AI controls",
    description: "AI-assisted browser controls that must be reachable from settings.",
    category: "panePrivacy",
    rank: 5,
  },
];

export const DEFAULT_THEME_SETTING_CONTROLS = [
  {
    id: "zen-theme-accent-color",
    scope: "global",
    label: "Accent color",
    description: "Sets the browser accent color used by Zen theme surfaces.",
    pref: "zen.theme.accent-color",
    defaultValue: "AccentColor",
    accessibilityNotes: [
      "Keep selected accent colors distinguishable in high contrast themes.",
    ],
    searchTerms: ["theme", "accent", "color", "global"],
  },
  {
    id: "zen-theme-disable-lightweight",
    scope: "global",
    label: "Disable lightweight themes",
    description:
      "Keeps installed browser themes from overriding Zen's managed theme surfaces.",
    pref: "zen.theme.disable-lightweight",
    defaultValue: true,
    accessibilityNotes: [
      "Use a visible focus ring even when lightweight themes are disabled.",
    ],
    searchTerms: ["theme", "lightweight", "addons", "global"],
  },
  {
    id: "zen-theme-content-separation",
    scope: "global",
    label: "Content element separation",
    description:
      "Controls the spacing between themed browser surfaces and content areas.",
    pref: "zen.theme.content-element-separation",
    defaultValue: 8,
    accessibilityNotes: [
      "Spacing changes must not collapse keyboard focus outlines.",
    ],
    searchTerms: ["theme", "spacing", "surface", "global"],
  },
  {
    id: "zen-workspace-switch-animation",
    scope: "workspace",
    label: "Workspace switch animation",
    description: "Controls the duration of workspace switching motion.",
    pref: "zen.workspaces.switch-animation-duration",
    defaultValue: 200,
    reducedMotionValue: 0,
    motionSensitive: true,
    accessibilityNotes: [
      "Reduced motion should resolve this control to zero animation duration.",
    ],
    searchTerms: ["workspace", "animation", "motion", "switch"],
  },
  {
    id: "zen-workspace-force-container",
    scope: "workspace",
    label: "Container workspace routing",
    description:
      "Switches to the workspace where a container is set as default when opening container tabs.",
    pref: "zen.workspaces.force-container-workspace",
    defaultValue: false,
    accessibilityNotes: [
      "The control must remain reachable by keyboard from workspace settings.",
    ],
    searchTerms: ["workspace", "container", "routing"],
  },
  {
    id: "zen-boosts-enabled",
    scope: "site-boost",
    label: "Enable Boosts",
    description: "Allows site-specific Boost styling to layer above the global theme.",
    pref: "zen.boosts.enabled",
    defaultValue: true,
    accessibilityNotes: [
      "Boost previews must preserve readable text contrast.",
    ],
    searchTerms: ["boost", "site", "mods", "style"],
  },
  {
    id: "zen-boosts-dissolve-on-zap",
    scope: "site-boost",
    label: "Dissolve Boost on zap",
    description:
      "Removes Boost styling when a site-specific zap action clears the customization.",
    pref: "zen.boosts.dissolve-on-zap",
    defaultValue: true,
    accessibilityNotes: [
      "The action state should be announced when exposed in browser UI.",
    ],
    searchTerms: ["boost", "site", "zap", "reset"],
  },
  {
    id: "zen-compact-toolbar-flash",
    scope: "compact-mode",
    label: "Toolbar flash popup",
    description:
      "Briefly shows the toolbar when switching tabs or opening new tabs in compact mode.",
    pref: "zen.view.compact.toolbar-flash-popup",
    defaultValue: false,
    dependsOn: {
      pref: "zen.view.compact.show-sidebar-and-toolbar-on-hover",
      value: true,
      defaultValue: true,
    },
    accessibilityNotes: [
      "Keyboard users need the toolbar to remain discoverable when compact mode hides chrome.",
    ],
    searchTerms: ["compact", "toolbar", "flash", "popup"],
  },
  {
    id: "zen-compact-animate-sidebar",
    scope: "compact-mode",
    label: "Animate compact sidebar",
    description: "Animates compact sidebar reveal and hide transitions.",
    pref: "zen.view.compact.animate-sidebar",
    defaultValue: true,
    reducedMotionValue: false,
    motionSensitive: true,
    accessibilityNotes: [
      "Reduced motion should keep the sidebar state change instant.",
    ],
    searchTerms: ["compact", "sidebar", "animation", "motion"],
  },
  {
    id: "zen-theme-use-system-colors",
    scope: "accessibility",
    label: "Use system colors",
    description: "Allows platform colors to drive Zen theme surfaces.",
    pref: "zen.theme.use-system-colors",
    defaultValue: false,
    accessibilityNotes: [
      "Respect platform high contrast and forced-color modes.",
    ],
    searchTerms: ["theme", "system", "colors", "contrast", "accessibility"],
  },
  {
    id: "zen-theme-border-radius",
    scope: "accessibility",
    label: "Theme border radius",
    description:
      "Uses platform-native rounding or a custom border radius for theme surfaces.",
    pref: "zen.theme.border-radius",
    defaultValue: -1,
    accessibilityNotes: [
      "Custom radius values must not clip focus outlines or status text.",
    ],
    searchTerms: ["theme", "radius", "focus", "accessibility"],
  },
  {
    id: "zen-ai-pdf-alt-text",
    scope: "ai",
    label: "PDF alt text assistance",
    description: "Controls whether AI-assisted PDF alt text generation is available.",
    pref: "browser.ml.pdfjs.enabled",
    defaultValue: false,
    l10nId: "preferences-ai-controls-pdfjs-control",
    visibleInCategory: true,
    accessibilityNotes: [
      "The setting must be visible from its settings category for screen reader users.",
    ],
    searchTerms: ["ai", "pdf", "alt", "text", "accessibility"],
  },
  {
    id: "zen-ai-smart-tab-groups",
    scope: "ai",
    label: "AI tab group suggestions",
    description: "Controls whether AI can suggest smart tab groups.",
    pref: "browser.ml.smartTabGroups.enabled",
    defaultValue: false,
    l10nId: "preferences-ai-controls-tab-group-suggestions-control",
    visibleInCategory: true,
    accessibilityNotes: [
      "The setting must be reachable without relying on settings search.",
    ],
    searchTerms: ["ai", "tab", "groups", "suggestions"],
  },
  {
    id: "zen-ai-link-preview-key-points",
    scope: "ai",
    label: "AI link preview key points",
    description: "Controls whether AI summarizes key points in link previews.",
    pref: "browser.ml.linkPreviewKeyPoints.enabled",
    defaultValue: false,
    l10nId: "preferences-ai-controls-key-points-control",
    visibleInCategory: true,
    accessibilityNotes: [
      "The category entry must expose the same control that settings search finds.",
    ],
    searchTerms: ["ai", "link", "preview", "key", "points"],
  },
];

function uniqueStrings(values) {
  return [...new Set(values.filter(value => typeof value === "string" && value))];
}

function tokenize(value) {
  return String(value ?? "")
    .toLowerCase()
    .split(/[^a-z0-9.-]+/)
    .filter(Boolean);
}

function normalizeControl(control, scopesById) {
  const scope = scopesById.get(control.scope);
  const searchTerms = uniqueStrings([
    ...tokenize(control.id),
    ...tokenize(control.label),
    ...tokenize(control.description),
    ...(control.searchTerms ?? []),
    control.scope,
    scope?.label,
    scope?.category,
  ]);

  return {
    ...control,
    category: control.category ?? scope?.category ?? null,
    visibleInCategory: control.visibleInCategory !== false,
    accessibilityNotes: Array.isArray(control.accessibilityNotes)
      ? [...control.accessibilityNotes]
      : [],
    searchTerms,
  };
}

export function buildThemeSettingsModel({
  scopes = THEME_SETTING_SCOPES,
  controls = DEFAULT_THEME_SETTING_CONTROLS,
} = {}) {
  const normalizedScopes = scopes.map(scope => ({ ...scope }));
  const scopesById = new Map(normalizedScopes.map(scope => [scope.id, scope]));
  const normalizedControls = controls.map(control =>
    normalizeControl(control, scopesById)
  );
  const sections = normalizedScopes
    .sort((a, b) => a.rank - b.rank)
    .map(scope => ({
      ...scope,
      scope: scope.id,
      controls: normalizedControls.filter(control => control.scope === scope.id),
    }));

  return {
    scopes: normalizedScopes,
    sections,
    controls: normalizedControls,
    controlById: new Map(normalizedControls.map(control => [control.id, control])),
  };
}

export function validateThemeSettingsModel(model) {
  const errors = [];
  const validScopes = new Set(model.scopes.map(scope => scope.id));
  const seenIds = new Set();

  for (const control of model.controls) {
    if (seenIds.has(control.id)) {
      errors.push(`Duplicate theme settings control id: ${control.id}`);
    }
    seenIds.add(control.id);

    if (!validScopes.has(control.scope)) {
      errors.push(`Unknown theme settings scope for ${control.id}: ${control.scope}`);
    }
  }

  return errors;
}

export function resolveThemeControlStates(
  model,
  { prefs = {}, reducedMotion = false } = {}
) {
  const states = new Map();

  for (const control of model.controls) {
    const hasPref = Object.hasOwn(prefs, control.pref);
    const value = hasPref ? prefs[control.pref] : control.defaultValue ?? null;
    const motionDisabled = Boolean(reducedMotion && control.motionSensitive);
    const effectiveValue = motionDisabled
      ? control.reducedMotionValue ?? false
      : value;
    const dependencyValue = control.dependsOn
      ? prefs[control.dependsOn.pref] ?? control.dependsOn.defaultValue ?? null
      : null;

    states.set(control.id, {
      id: control.id,
      pref: control.pref,
      value,
      effectiveValue,
      visible: true,
      disabled:
        Boolean(control.dependsOn) && dependencyValue !== control.dependsOn.value,
      motionDisabled,
    });
  }

  return states;
}

export function searchThemeSettings(
  query,
  { model = buildThemeSettingsModel(), limit = 10 } = {}
) {
  const tokens = tokenize(query);
  if (!tokens.length) {
    return [];
  }

  return model.controls
    .map(control => {
      const haystack = uniqueStrings([
        control.id,
        control.label,
        control.description,
        control.pref,
        control.category,
        ...(control.searchTerms ?? []),
      ])
        .join(" ")
        .toLowerCase();
      const matchedTokens = tokens.filter(token => haystack.includes(token));

      return {
        control,
        matchedTokens,
        score: matchedTokens.length / tokens.length,
      };
    })
    .filter(result => result.matchedTokens.length === tokens.length)
    .sort((a, b) => {
      if (a.score !== b.score) {
        return b.score - a.score;
      }
      return a.control.label.localeCompare(b.control.label);
    })
    .slice(0, limit)
    .map(result => result.control);
}
