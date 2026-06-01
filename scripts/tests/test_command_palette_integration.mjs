import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { buildZenCommandRegistry } from "../../src/zen/kbs/ZenCommandRegistry.mjs";
import {
  COMMAND_PALETTE_DISPATCH_EVENT,
  COMMAND_PALETTE_OPEN_EVENT,
  buildCommandPaletteViewModel,
  createCommandPaletteDispatchDetail,
  createCommandPaletteOpenDetail,
  getNextCommandPaletteItemId,
} from "../../src/zen/kbs/ZenCommandPaletteIntegration.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

test("buildCommandPaletteViewModel creates a browser dialog contract", () => {
  const registry = buildZenCommandRegistry();
  const view = buildCommandPaletteViewModel({
    registry,
    query: "",
    availability: {
      "glance.close": false,
    },
  });

  assert.equal(view.id, "zen-command-palette");
  assert.equal(view.role, "dialog");
  assert.equal(view.searchInput.autofocus, true);
  assert.equal(view.searchInput.value, "");
  assert.equal(view.items.length, registry.commands.length);
  assert.equal(view.selectedItemId, "workspace.next");
  assert.deepEqual(
    view.groups.map(group => group.id),
    ["workspace", "split-view", "glance", "url", "current-tab"]
  );

  const disabled = view.itemById.get("glance.close");
  assert.equal(disabled.disabled, true);
  assert.equal(disabled.ariaDisabled, "true");
  assert.equal(disabled.role, "option");
});

test("buildCommandPaletteViewModel filters query results and preserves shortcuts", () => {
  const registry = buildZenCommandRegistry();
  const view = buildCommandPaletteViewModel({
    registry,
    query: "copy markdown",
    shortcuts: {
      "url.copy-markdown": {
        key: "c",
        modifiers: { accel: true, shift: true },
      },
    },
  });

  assert.deepEqual(
    view.items.map(item => item.id),
    ["url.copy-markdown"]
  );
  assert.equal(view.selectedItemId, "url.copy-markdown");
  assert.equal(view.items[0].shortcutCombo, "accel+shift+c");
  assert.deepEqual(view.emptyState, {
    visible: false,
    l10nId: "zen-command-palette-empty-state",
  });
});

test("buildCommandPaletteViewModel exposes empty and navigation states", () => {
  const view = buildCommandPaletteViewModel({
    query: "definitely not a command",
  });

  assert.deepEqual(view.items, []);
  assert.equal(view.selectedItemId, null);
  assert.deepEqual(view.emptyState, {
    visible: true,
    l10nId: "zen-command-palette-empty-state",
  });
  assert.equal(
    getNextCommandPaletteItemId({
      items: [
        { id: "one", disabled: false },
        { id: "two", disabled: true },
        { id: "three", disabled: false },
      ],
      activeItemId: "one",
      direction: 1,
    }),
    "three"
  );
  assert.equal(
    getNextCommandPaletteItemId({
      items: [
        { id: "one", disabled: false },
        { id: "two", disabled: true },
        { id: "three", disabled: false },
      ],
      activeItemId: null,
      direction: 1,
    }),
    "one"
  );
});

test("command palette open and dispatch details are stable browser events", () => {
  assert.equal(COMMAND_PALETTE_OPEN_EVENT, "ZenCommandPalette:Open");
  assert.equal(COMMAND_PALETTE_DISPATCH_EVENT, "ZenCommandPalette:Dispatch");
  assert.deepEqual(createCommandPaletteOpenDetail({ source: "shortcut", query: "tab" }), {
    source: "shortcut",
    query: "tab",
    focusSearch: true,
  });
  assert.deepEqual(
    createCommandPaletteDispatchDetail({
      commandId: "current-tab.duplicate",
      source: "keyboard",
    }),
    {
      commandId: "current-tab.duplicate",
      source: "keyboard",
    }
  );
});

test("command palette integration module is packaged", () => {
  const packageJson = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));
  const jar = fs.readFileSync(path.join(repoRoot, "src/zen/kbs/jar.inc.mn"), "utf8");

  assert.equal(
    packageJson.scripts["test:command-palette-integration"],
    "node --test scripts/tests/test_command_palette_integration.mjs"
  );
  assert.match(jar, /ZenCommandPaletteIntegration\.mjs/);
});
