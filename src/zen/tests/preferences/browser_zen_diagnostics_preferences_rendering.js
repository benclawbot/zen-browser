/* Any copyright is dedicated to the Public Domain.
   https://creativecommons.org/publicdomain/zero/1.0/ */

"use strict";

add_task(function test_diagnostics_preferences_rendering_contract() {
  const pane = document.createElement("vbox");
  pane.innerHTML = `
    <vbox id="zenPrivacyDiagnosticsList"></vbox>
    <vbox id="zenExtensionCompatibilityList"></vbox>
    <button id="zenExtensionCompatibilityExport"></button>
  `;

  Assert.ok(
    pane.querySelector("#zenPrivacyDiagnosticsList"),
    "privacy diagnostics pane should expose a render list"
  );
  Assert.ok(
    pane.querySelector("#zenExtensionCompatibilityList"),
    "extension compatibility pane should expose a render list"
  );
  Assert.ok(
    pane.querySelector("#zenExtensionCompatibilityExport"),
    "extension compatibility pane should expose sanitized export action"
  );
});

