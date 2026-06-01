/* Any copyright is dedicated to the Public Domain.
   https://creativecommons.org/publicdomain/zero/1.0/ */

"use strict";

const {
  buildCommandPaletteViewModel,
  createCommandPaletteOpenDetail,
} = ChromeUtils.importESModule(
  "chrome://browser/content/zen-components/ZenCommandPaletteIntegration.mjs"
);

add_task(function test_command_palette_dialog_contract_renders_accessible_listbox() {
  const detail = createCommandPaletteOpenDetail({
    source: "browser-test",
    query: "tab",
  });
  const model = buildCommandPaletteViewModel({ query: detail.query });
  const dialog = document.createElement("section");
  const input = document.createElement("input");
  const listbox = document.createElement("div");

  dialog.id = model.id;
  dialog.setAttribute("role", model.role);
  input.id = model.searchInput.id;
  input.setAttribute("role", model.searchInput.role);
  input.setAttribute("aria-controls", model.searchInput.ariaControls);
  input.value = model.searchInput.value;
  listbox.id = model.listbox.id;
  listbox.setAttribute("role", model.listbox.role);

  for (const item of model.items) {
    const option = document.createElement("button");
    option.id = item.id;
    option.setAttribute("role", item.role);
    option.setAttribute("aria-disabled", item.ariaDisabled);
    option.textContent = item.label;
    listbox.appendChild(option);
  }

  dialog.append(input, listbox);

  Assert.equal(dialog.getAttribute("role"), "dialog", "palette should be a dialog");
  Assert.equal(
    dialog.querySelector('[role="listbox"]').id,
    "zen-command-palette-results",
    "palette should render a stable listbox target"
  );
  Assert.greater(
    dialog.querySelectorAll('[role="option"]').length,
    0,
    "palette should render command options"
  );
});

