// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

import { buildZenCommandRegistry } from "./ZenCommandRegistry.mjs";
import {
  normalizeShortcutCombo,
  resolveShortcutConflicts,
} from "./ZenKeyboardShortcutConflicts.mjs";

function tokenize(value) {
  return String(value ?? "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function shortcutForCommand(command, shortcuts) {
  return shortcuts[command.id] ?? command.defaultShortcut ?? null;
}

function commandSearchText(command, registry) {
  const category = registry.categoryById.get(command.category);
  return [
    command.id,
    command.label,
    command.description,
    command.category,
    category?.label,
    ...(command.keywords ?? []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function availabilityForCommand(command, availability) {
  const available = availability?.[command.id];
  if (typeof available === "undefined") {
    return { enabled: true };
  }
  return typeof available === "function" ? available(command) : available;
}

export function buildCommandPaletteItems({
  registry = buildZenCommandRegistry(),
  shortcuts = {},
  precedenceById = {},
  keycodeMap = {},
  availability = {},
} = {}) {
  const activeShortcuts = registry.commands
    .map(command => ({
      id: command.id,
      context: "browser",
      ...(shortcutForCommand(command, shortcuts) ?? {}),
    }))
    .filter(shortcut => shortcut.key || shortcut.keycode);

  return registry.commands.map(command => {
    const shortcut = shortcutForCommand(command, shortcuts);
    const paletteShortcut = shortcut
      ? { id: command.id, context: "browser", ...shortcut }
      : null;
    const conflictResolution = paletteShortcut
      ? resolveShortcutConflicts(activeShortcuts, paletteShortcut, {
          keycodeMap,
          ignoreId: command.id,
          precedence: precedenceById[command.id] ?? "browser-first",
        })
      : {
          hasConflicts: false,
          conflicts: [],
          allowedConflicts: [],
          blockingConflicts: [],
          precedence: precedenceById[command.id] ?? "browser-first",
        };

    return {
      id: command.id,
      command,
      label: command.label,
      description: command.description,
      category: command.category,
      action: command.action,
      shortcut,
      shortcutCombo: paletteShortcut
        ? normalizeShortcutCombo(paletteShortcut, { keycodeMap })
        : "",
      conflictResolution,
      availability: availabilityForCommand(command, availability),
    };
  });
}

export function searchCommandPalette(
  query,
  {
    registry = buildZenCommandRegistry(),
    shortcuts = {},
    precedenceById = {},
    keycodeMap = {},
    availability = {},
    limit = 10,
  } = {}
) {
  const tokens = tokenize(query);
  const items = buildCommandPaletteItems({
    registry,
    shortcuts,
    precedenceById,
    keycodeMap,
    availability,
  });

  if (!tokens.length) {
    return items.slice(0, limit);
  }

  return items
    .map(item => {
      const text = commandSearchText(item.command, registry);
      const matched = tokens.filter(token => text.includes(token));
      return {
        item,
        score: matched.length,
      };
    })
    .filter(result => result.score === tokens.length)
    .sort((a, b) => {
      if (a.score !== b.score) {
        return b.score - a.score;
      }
      return a.item.label.localeCompare(b.item.label);
    })
    .slice(0, limit)
    .map(result => result.item);
}

export function dispatchCommandPaletteAction(
  commandId,
  { registry = buildZenCommandRegistry(), handlers = {}, context = {} } = {}
) {
  const command = registry.commandById.get(commandId);
  if (!command) {
    return { dispatched: false, commandId, reason: "unknown-command" };
  }

  const handler = handlers[command.action] ?? handlers[command.id];
  if (typeof handler !== "function") {
    return { dispatched: false, commandId, reason: "missing-handler" };
  }

  handler(context, command);
  return { dispatched: true, commandId };
}
