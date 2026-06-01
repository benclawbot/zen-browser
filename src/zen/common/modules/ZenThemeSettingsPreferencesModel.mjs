// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

import {
  buildThemeSettingsModel,
  resolveThemeControlStates,
  searchThemeSettings,
} from "./ZenThemeSettingsModel.mjs";

function componentForControl(control) {
  if (typeof control.defaultValue === "boolean") {
    return "toggle";
  }
  if (typeof control.defaultValue === "number") {
    return "number";
  }
  return "text";
}

function preferenceControl(control, state) {
  return {
    id: control.id,
    scope: control.scope,
    category: control.category,
    pref: control.pref,
    label: control.label,
    description: control.description,
    l10nId: control.l10nId ?? null,
    component: componentForControl(control),
    defaultValue: control.defaultValue ?? null,
    value: state?.value ?? control.defaultValue ?? null,
    effectiveValue: state?.effectiveValue ?? control.defaultValue ?? null,
    visible: state?.visible !== false,
    disabled: Boolean(state?.disabled),
    motionDisabled: Boolean(state?.motionDisabled),
    dependsOn: control.dependsOn ? { ...control.dependsOn } : null,
    accessibilityNotes: [...(control.accessibilityNotes ?? [])],
    searchTerms: [...(control.searchTerms ?? [])],
    visibleInCategory: control.visibleInCategory !== false,
    readOnly: false,
  };
}

function preferenceSection(section, stateByControlId) {
  const controls = section.controls.map(control =>
    preferenceControl(control, stateByControlId.get(control.id))
  );

  return {
    id: section.scope,
    scope: section.scope,
    category: section.category,
    label: section.label,
    description: section.description,
    controls,
  };
}

export function buildThemeSettingsPreferencesModel({
  model = buildThemeSettingsModel(),
  prefs = {},
  reducedMotion = false,
  query = "",
} = {}) {
  const stateByControlId = resolveThemeControlStates(model, {
    prefs,
    reducedMotion,
  });
  const sections = model.sections.map(section =>
    preferenceSection(section, stateByControlId)
  );
  const controls = sections.flatMap(section => section.controls);
  const controlById = new Map(controls.map(control => [control.id, control]));
  const searchResults = query
    ? searchThemeSettings(query, { model }).map(control => controlById.get(control.id))
    : [];

  return {
    sections,
    controls,
    controlById,
    searchResults,
  };
}

export function getThemeSettingsPreferencesSummary(preferences) {
  return {
    sectionCount: preferences.sections.length,
    controlCount: preferences.controls.length,
    disabledCount: preferences.controls.filter(control => control.disabled).length,
    motionDisabledCount: preferences.controls.filter(control => control.motionDisabled)
      .length,
    searchableControlCount: preferences.controls.filter(
      control => control.searchTerms.length > 0
    ).length,
  };
}
