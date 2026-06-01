/* Any copyright is dedicated to the Public Domain.
   https://creativecommons.org/publicdomain/zero/1.0/ */

"use strict";

const { buildThemeSettingsPreferencesModel } = ChromeUtils.importESModule(
  "chrome://browser/content/zen-components/ZenThemeSettingsPreferencesModel.mjs"
);

add_task(function test_theme_settings_render_pref_controls() {
  const preferences = buildThemeSettingsPreferencesModel({
    query: "compact",
  });
  const zenThemeSettings = document.createElement("vbox");

  for (const control of preferences.controls.slice(0, 4)) {
    const input = document.createElement("input");
    input.id = control.id;
    input.setAttribute("data-pref", control.pref);
    input.setAttribute("data-component", control.component);
    input.disabled = control.disabled;
    zenThemeSettings.appendChild(input);
  }

  Assert.greater(
    zenThemeSettings.querySelectorAll("[data-pref]").length,
    0,
    "theme settings should render pref-backed controls"
  );
  Assert.greaterOrEqual(
    preferences.searchResults.length,
    1,
    "theme settings search should find compact-mode controls"
  );
});

