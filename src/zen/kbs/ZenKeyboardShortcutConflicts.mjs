// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

const MODIFIER_ORDER = ["control", "accel", "meta", "alt", "shift"];
const VALID_PRECEDENCE = new Set([
  "browser-first",
  "site-first",
  "context-dependent",
]);

function getValue(shortcut, key, methodName, fallback = undefined) {
  if (shortcut == null) {
    return fallback;
  }
  if (Object.hasOwn(shortcut, key)) {
    return shortcut[key];
  }
  if (typeof shortcut[methodName] === "function") {
    return shortcut[methodName]();
  }
  return fallback;
}

function getModifiers(shortcut) {
  const modifiers = getValue(shortcut, "modifiers", "getModifiers", {});
  if (typeof modifiers?.toJSONString === "function") {
    return modifiers.toJSONString();
  }
  return modifiers ?? {};
}

function isActiveShortcut(shortcut) {
  const disabled = getValue(shortcut, "disabled", "isDisabled", false);
  const internal = getValue(shortcut, "internal", "isInternal", false);
  return !disabled && !internal;
}

function normalizeKeyValue(rawKey, rawKeycode, keycodeMap = {}) {
  const key = typeof rawKey === "string" ? rawKey.trim() : "";
  const keycode = typeof rawKeycode === "string" ? rawKeycode.trim() : "";

  if (keycode) {
    return keycode.toUpperCase();
  }

  if (!key) {
    return "";
  }

  const mappedKeycode = keycodeMap[key.toUpperCase()];
  if (mappedKeycode) {
    return mappedKeycode.toUpperCase();
  }

  return key.toLowerCase();
}

export function normalizeShortcutCombo(shortcut, { keycodeMap = {} } = {}) {
  const key = getValue(shortcut, "key", "getKeyName", "");
  const keycode = getValue(shortcut, "keycode", "getKeyCode", "");
  const normalizedKey = normalizeKeyValue(key, keycode, keycodeMap);
  if (!normalizedKey) {
    return "";
  }

  const modifiers = getModifiers(shortcut);
  const parts = MODIFIER_ORDER.filter(name => Boolean(modifiers[name]));
  parts.push(normalizedKey);
  return parts.join("+");
}

function getShortcutContext(shortcut) {
  return getValue(shortcut, "context", "getContext", "browser") || "browser";
}

export function findShortcutConflicts(
  shortcuts,
  candidate,
  { keycodeMap = {}, ignoreId = undefined } = {}
) {
  const candidateId =
    ignoreId ?? getValue(candidate, "id", "getID", undefined);
  const candidateCombo = normalizeShortcutCombo(candidate, { keycodeMap });
  if (!candidateCombo) {
    return [];
  }

  return shortcuts
    .filter(shortcut => {
      const shortcutId = getValue(shortcut, "id", "getID", undefined);
      if (shortcutId && candidateId && shortcutId === candidateId) {
        return false;
      }
      if (!isActiveShortcut(shortcut)) {
        return false;
      }
      return normalizeShortcutCombo(shortcut, { keycodeMap }) === candidateCombo;
    })
    .map(shortcut => ({
      shortcut,
      combo: candidateCombo,
      context: getShortcutContext(shortcut),
    }));
}

export function resolveShortcutConflicts(
  shortcuts,
  candidate,
  {
    keycodeMap = {},
    ignoreId = undefined,
    precedence = "browser-first",
  } = {}
) {
  if (!VALID_PRECEDENCE.has(precedence)) {
    throw new Error(`Unsupported shortcut precedence: ${precedence}`);
  }

  const conflicts = findShortcutConflicts(shortcuts, candidate, {
    keycodeMap,
    ignoreId,
  });
  const candidateContext = getShortcutContext(candidate);
  const allowedConflicts = [];
  const blockingConflicts = [];

  for (const conflict of conflicts) {
    const conflictIsSite = conflict.context === "site";
    const candidateIsBrowser = candidateContext === "browser";
    const allowed =
      (precedence === "site-first" || precedence === "context-dependent") &&
      conflictIsSite &&
      candidateIsBrowser;

    if (allowed) {
      allowedConflicts.push(conflict);
    } else {
      blockingConflicts.push(conflict);
    }
  }

  return {
    hasConflicts: conflicts.length > 0,
    conflicts,
    allowedConflicts,
    blockingConflicts,
    precedence,
  };
}
