import assert from "node:assert/strict";
import test from "node:test";

import {
  findShortcutConflicts,
  normalizeShortcutCombo,
  resolveShortcutConflicts,
} from "../../src/zen/kbs/ZenKeyboardShortcutConflicts.mjs";

const KEYCODE_MAP = {
  ARROWLEFT: "VK_LEFT",
  F5: "VK_F5",
};

test("normalizes key names, keycodes, and modifier ordering", () => {
  assert.equal(
    normalizeShortcutCombo(
      {
        key: "ArrowLeft",
        modifiers: { shift: true, accel: true },
      },
      { keycodeMap: KEYCODE_MAP }
    ),
    "accel+shift+VK_LEFT"
  );

  assert.equal(
    normalizeShortcutCombo(
      {
        keycode: "VK_F5",
        modifiers: { alt: true, control: true },
      },
      { keycodeMap: KEYCODE_MAP }
    ),
    "control+alt+VK_F5"
  );
});

test("finds active duplicate browser shortcuts and preserves original entries", () => {
  const existing = [
    {
      id: "copy-url",
      key: "C",
      modifiers: { accel: true, shift: true },
      context: "browser",
    },
    {
      id: "disabled-copy",
      key: "C",
      modifiers: { accel: true, shift: true },
      disabled: true,
      context: "browser",
    },
  ];

  const conflicts = findShortcutConflicts(
    existing,
    {
      id: "copy-url-markdown",
      key: "c",
      modifiers: { shift: true, accel: true },
      context: "browser",
    },
    { keycodeMap: KEYCODE_MAP }
  );

  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].shortcut, existing[0]);
  assert.equal(conflicts[0].combo, "accel+shift+c");
});

test("ignores same shortcut id, empty shortcuts, and internal shortcuts", () => {
  const conflicts = findShortcutConflicts(
    [
      {
        id: "same",
        key: "N",
        modifiers: { accel: true },
        context: "browser",
      },
      {
        id: "empty",
        key: "",
        modifiers: { accel: true },
        context: "browser",
      },
      {
        id: "internal",
        key: "N",
        modifiers: { accel: true },
        internal: true,
        context: "browser",
      },
    ],
    {
      id: "same",
      key: "N",
      modifiers: { accel: true },
      context: "browser",
    },
    { keycodeMap: KEYCODE_MAP }
  );

  assert.deepEqual(conflicts, []);
});

test("resolves browser and site conflicts using explicit precedence", () => {
  const browserConflict = {
    id: "copy-url",
    key: "C",
    modifiers: { accel: true },
    context: "browser",
  };
  const siteConflict = {
    id: "site-copy",
    key: "C",
    modifiers: { accel: true },
    context: "site",
  };
  const candidate = {
    id: "candidate",
    key: "C",
    modifiers: { accel: true },
    context: "browser",
  };

  const browserFirst = resolveShortcutConflicts(
    [browserConflict, siteConflict],
    candidate,
    { precedence: "browser-first", keycodeMap: KEYCODE_MAP }
  );

  assert.equal(browserFirst.hasConflicts, true);
  assert.equal(browserFirst.blockingConflicts.length, 2);

  const siteFirst = resolveShortcutConflicts(
    [browserConflict, siteConflict],
    candidate,
    { precedence: "site-first", keycodeMap: KEYCODE_MAP }
  );

  assert.equal(siteFirst.hasConflicts, true);
  assert.equal(siteFirst.blockingConflicts.length, 1);
  assert.equal(siteFirst.allowedConflicts.length, 1);
  assert.equal(siteFirst.allowedConflicts[0].shortcut.id, "site-copy");
});
