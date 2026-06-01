// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

export const ZEN_COMMAND_CATEGORIES = [
  {
    id: "workspace",
    label: "Workspaces",
    shortcutGroup: "zen-workspace",
  },
  {
    id: "split-view",
    label: "Split View",
    shortcutGroup: "zen-split-view",
  },
  {
    id: "glance",
    label: "Glance",
    shortcutGroup: "zen-other",
  },
  {
    id: "url",
    label: "URL",
    shortcutGroup: "zen-other",
  },
  {
    id: "current-tab",
    label: "Current Tab",
    shortcutGroup: "zen-other",
  },
];

export const DEFAULT_ZEN_COMMANDS = [
  {
    id: "workspace.next",
    label: "Next workspace",
    description: "Switches to the next workspace.",
    category: "workspace",
    action: "workspace.next",
    defaultShortcut: { key: "ArrowDown", modifiers: { accel: true } },
    keywords: ["space", "switch", "next"],
  },
  {
    id: "workspace.previous",
    label: "Previous workspace",
    description: "Switches to the previous workspace.",
    category: "workspace",
    action: "workspace.previous",
    defaultShortcut: { key: "ArrowUp", modifiers: { accel: true } },
    keywords: ["space", "switch", "previous"],
  },
  {
    id: "workspace.move-tab",
    label: "Move tab to workspace",
    description: "Moves the current tab to another workspace.",
    category: "workspace",
    action: "workspace.move-tab",
    defaultShortcut: null,
    keywords: ["space", "move", "tab"],
  },
  {
    id: "split-view.toggle",
    label: "Toggle split view",
    description: "Creates or closes split view for the current tab selection.",
    category: "split-view",
    action: "split-view.toggle",
    defaultShortcut: null,
    keywords: ["split", "side by side", "layout"],
  },
  {
    id: "split-view.close",
    label: "Close split view",
    description: "Closes the active split view.",
    category: "split-view",
    action: "split-view.close",
    defaultShortcut: null,
    keywords: ["split", "close", "unsplit"],
  },
  {
    id: "glance.open-selection",
    label: "Open selection in Glance",
    description: "Opens the selected link or URL in Glance.",
    category: "glance",
    action: "glance.open-selection",
    defaultShortcut: null,
    keywords: ["preview", "peek", "link"],
  },
  {
    id: "glance.close",
    label: "Close Glance",
    description: "Closes the active Glance panel.",
    category: "glance",
    action: "glance.close",
    defaultShortcut: null,
    keywords: ["preview", "peek", "dismiss"],
  },
  {
    id: "url.focus",
    label: "Focus address bar",
    description: "Focuses the address bar.",
    category: "url",
    action: "url.focus",
    defaultShortcut: { key: "l", modifiers: { accel: true } },
    keywords: ["location", "address", "search"],
  },
  {
    id: "url.copy",
    label: "Copy URL",
    description: "Copies the current page URL.",
    category: "url",
    action: "url.copy",
    defaultShortcut: null,
    keywords: ["link", "clipboard", "address"],
  },
  {
    id: "url.copy-markdown",
    label: "Copy URL as Markdown",
    description: "Copies the current page title and URL as a Markdown link.",
    category: "url",
    action: "url.copy-markdown",
    defaultShortcut: null,
    keywords: ["copy", "url", "markdown", "link"],
  },
  {
    id: "current-tab.close",
    label: "Close current tab",
    description: "Closes the current tab.",
    category: "current-tab",
    action: "current-tab.close",
    defaultShortcut: { key: "w", modifiers: { accel: true } },
    keywords: ["tab", "close"],
  },
  {
    id: "current-tab.duplicate",
    label: "Duplicate current tab",
    description: "Duplicates the current tab.",
    category: "current-tab",
    action: "current-tab.duplicate",
    defaultShortcut: null,
    keywords: ["tab", "copy", "clone"],
  },
  {
    id: "current-tab.pin",
    label: "Pin current tab",
    description: "Pins or unpins the current tab.",
    category: "current-tab",
    action: "current-tab.pin",
    defaultShortcut: null,
    keywords: ["tab", "pinned", "essential"],
  },
];

const VALID_PRECEDENCE = new Set([
  "browser-first",
  "site-first",
  "context-dependent",
]);

function cloneShortcut(shortcut) {
  if (!shortcut) {
    return null;
  }
  return {
    ...shortcut,
    modifiers: { ...(shortcut.modifiers ?? {}) },
  };
}

function normalizeCommand(command, categoryById) {
  const category = categoryById.get(command.category);
  return {
    ...command,
    shortcutGroup:
      command.shortcutGroup ?? category?.shortcutGroup ?? "zen-other",
    defaultShortcut: cloneShortcut(command.defaultShortcut),
    keywords: [...new Set([...(command.keywords ?? []), command.category])],
  };
}

export function buildZenCommandRegistry({
  categories = ZEN_COMMAND_CATEGORIES,
  commands = DEFAULT_ZEN_COMMANDS,
} = {}) {
  const normalizedCategories = categories.map(category => ({ ...category }));
  const categoryById = new Map(
    normalizedCategories.map(category => [category.id, category])
  );
  const normalizedCommands = commands.map(command =>
    normalizeCommand(command, categoryById)
  );

  return {
    categories: normalizedCategories,
    categoryById,
    commands: normalizedCommands,
    commandById: new Map(normalizedCommands.map(command => [command.id, command])),
  };
}

export function validateZenCommandRegistry(registry) {
  const errors = [];
  const ids = new Set();

  for (const command of registry.commands) {
    if (ids.has(command.id)) {
      errors.push(`Duplicate command id: ${command.id}`);
    }
    ids.add(command.id);

    if (!command.label) {
      errors.push(`Command ${command.id} is missing a label`);
    }
    if (!registry.categoryById.has(command.category)) {
      errors.push(`Command ${command.id} uses unknown category: ${command.category}`);
    }
  }

  return errors;
}

function profileEntryForCommand(command, shortcuts, precedenceById) {
  return {
    id: command.id,
    shortcut: cloneShortcut(shortcuts[command.id] ?? command.defaultShortcut),
    precedence: precedenceById[command.id] ?? "browser-first",
  };
}

export function exportCommandProfile({
  registry = buildZenCommandRegistry(),
  shortcuts = {},
  precedenceById = {},
} = {}) {
  return {
    schemaVersion: 1,
    commands: registry.commands.map(command =>
      profileEntryForCommand(command, shortcuts, precedenceById)
    ),
  };
}

export function importCommandProfile(
  profile,
  { registry = buildZenCommandRegistry() } = {}
) {
  const shortcuts = {};
  const precedenceById = {};
  const unknownCommandIds = [];

  for (const entry of profile?.commands ?? []) {
    if (!registry.commandById.has(entry.id)) {
      unknownCommandIds.push(entry.id);
      continue;
    }
    shortcuts[entry.id] = cloneShortcut(entry.shortcut);
    precedenceById[entry.id] = VALID_PRECEDENCE.has(entry.precedence)
      ? entry.precedence
      : "browser-first";
  }

  return {
    shortcuts,
    precedenceById,
    unknownCommandIds,
  };
}

export function resetCommandGroup(
  shortcutGroup,
  {
    registry = buildZenCommandRegistry(),
    shortcuts = {},
    precedenceById = {},
  } = {}
) {
  const nextShortcuts = { ...shortcuts };
  const nextPrecedence = { ...precedenceById };

  for (const command of registry.commands) {
    if (command.shortcutGroup !== shortcutGroup) {
      continue;
    }
    nextShortcuts[command.id] = cloneShortcut(command.defaultShortcut);
    nextPrecedence[command.id] = "browser-first";
  }

  return {
    shortcuts: nextShortcuts,
    precedenceById: nextPrecedence,
  };
}

export function resetAllCommandShortcuts({
  registry = buildZenCommandRegistry(),
} = {}) {
  return Object.fromEntries(
    registry.commands.map(command => [
      command.id,
      cloneShortcut(command.defaultShortcut),
    ])
  );
}
