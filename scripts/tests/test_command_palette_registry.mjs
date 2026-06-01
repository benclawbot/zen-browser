import assert from "node:assert/strict";
import test from "node:test";

import {
  buildZenCommandRegistry,
  exportCommandProfile,
  importCommandProfile,
  resetAllCommandShortcuts,
  resetCommandGroup,
  validateZenCommandRegistry,
} from "../../src/zen/kbs/ZenCommandRegistry.mjs";
import {
  buildCommandPaletteItems,
  dispatchCommandPaletteAction,
  searchCommandPalette,
} from "../../src/zen/kbs/ZenCommandPalette.mjs";

test("command registry exposes workspace, split-view, Glance, URL, and current-tab commands", () => {
  const registry = buildZenCommandRegistry();

  assert.deepEqual(
    registry.categories.map(category => category.id),
    ["workspace", "split-view", "glance", "url", "current-tab"]
  );
  assert.ok(registry.commandById.has("workspace.next"));
  assert.ok(registry.commandById.has("split-view.toggle"));
  assert.ok(registry.commandById.has("glance.open-selection"));
  assert.ok(registry.commandById.has("url.copy-markdown"));
  assert.ok(registry.commandById.has("current-tab.duplicate"));
  assert.deepEqual(validateZenCommandRegistry(registry), []);
});

test("command palette filters registry commands without creating a second action list", () => {
  const registry = buildZenCommandRegistry();
  const results = searchCommandPalette("copy url markdown", { registry });

  assert.deepEqual(
    results.map(result => result.id),
    ["url.copy-markdown"]
  );
  assert.equal(results[0].command, registry.commandById.get("url.copy-markdown"));
  assert.equal(results[0].category, "url");
});

test("palette items annotate shortcut conflicts through the shared shortcut model", () => {
  const registry = buildZenCommandRegistry();
  const shortcuts = {
    "url.copy": {
      id: "url.copy",
      key: "c",
      modifiers: { accel: true, shift: true },
      context: "browser",
    },
    "url.copy-markdown": {
      id: "url.copy-markdown",
      key: "c",
      modifiers: { accel: true, shift: true },
      context: "browser",
    },
  };

  const markdown = buildCommandPaletteItems({
    registry,
    shortcuts,
  }).find(item => item.id === "url.copy-markdown");

  assert.equal(markdown.shortcutCombo, "accel+shift+c");
  assert.equal(markdown.conflictResolution.hasConflicts, true);
  assert.equal(markdown.conflictResolution.blockingConflicts.length, 1);
});

test("dispatchCommandPaletteAction routes through the registry action id", () => {
  const registry = buildZenCommandRegistry();
  const calls = [];

  const result = dispatchCommandPaletteAction("workspace.next", {
    registry,
    handlers: {
      "workspace.next": context => calls.push(["next", context.windowId]),
    },
    context: { windowId: "win-1" },
  });

  assert.deepEqual(result, { dispatched: true, commandId: "workspace.next" });
  assert.deepEqual(calls, [["next", "win-1"]]);
});

test("command shortcut profiles import, export, reset a group, and reset all", () => {
  const registry = buildZenCommandRegistry();
  const customProfile = importCommandProfile(
    {
      schemaVersion: 1,
      commands: [
        {
          id: "workspace.next",
          shortcut: { key: "ArrowDown", modifiers: { accel: true } },
          precedence: "context-dependent",
        },
        {
          id: "unknown.command",
          shortcut: { key: "x", modifiers: { accel: true } },
          precedence: "browser-first",
        },
      ],
    },
    { registry }
  );

  assert.deepEqual(customProfile.unknownCommandIds, ["unknown.command"]);
  assert.equal(customProfile.precedenceById["workspace.next"], "context-dependent");

  const resetWorkspaces = resetCommandGroup("zen-workspace", {
    registry,
    shortcuts: customProfile.shortcuts,
    precedenceById: customProfile.precedenceById,
  });
  assert.deepEqual(
    resetWorkspaces.shortcuts["workspace.next"],
    registry.commandById.get("workspace.next").defaultShortcut
  );
  assert.equal(resetWorkspaces.precedenceById["workspace.next"], "browser-first");

  const exported = exportCommandProfile({
    registry,
    shortcuts: resetAllCommandShortcuts({ registry }),
    precedenceById: resetWorkspaces.precedenceById,
  });
  assert.equal(exported.schemaVersion, 1);
  assert.ok(exported.commands.every(entry => registry.commandById.has(entry.id)));
});
