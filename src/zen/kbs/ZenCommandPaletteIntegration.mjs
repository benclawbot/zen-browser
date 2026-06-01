// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

import { buildZenCommandRegistry } from "./ZenCommandRegistry.mjs";
import {
  buildCommandPaletteItems,
  searchCommandPalette,
} from "./ZenCommandPalette.mjs";

export const COMMAND_PALETTE_OPEN_EVENT = "ZenCommandPalette:Open";
export const COMMAND_PALETTE_DISPATCH_EVENT = "ZenCommandPalette:Dispatch";

function paletteItemsForQuery(query, options) {
  return query
    ? searchCommandPalette(query, options)
    : buildCommandPaletteItems(options);
}

function viewItem(item, index) {
  const disabled =
    item.availability === false || item.availability?.enabled === false;
  return {
    id: item.id,
    index,
    role: "option",
    label: item.label,
    description: item.description,
    category: item.category,
    action: item.action,
    shortcut: item.shortcut,
    shortcutCombo: item.shortcutCombo,
    conflictResolution: item.conflictResolution,
    disabled,
    ariaDisabled: disabled ? "true" : "false",
  };
}

function groupItemsByCategory(registry, items) {
  const itemsByCategory = new Map();
  for (const item of items) {
    const existing = itemsByCategory.get(item.category) ?? [];
    existing.push(item.id);
    itemsByCategory.set(item.category, existing);
  }

  return registry.categories
    .filter(category => itemsByCategory.has(category.id))
    .map(category => ({
      id: category.id,
      label: category.label,
      itemIds: itemsByCategory.get(category.id),
    }));
}

export function buildCommandPaletteViewModel({
  registry = buildZenCommandRegistry(),
  query = "",
  shortcuts = {},
  precedenceById = {},
  availability = {},
  keycodeMap = {},
} = {}) {
  const items = paletteItemsForQuery(query, {
    registry,
    shortcuts,
    precedenceById,
    availability,
    keycodeMap,
  }).map(viewItem);
  const itemById = new Map(items.map(item => [item.id, item]));
  const selectedItem = items.find(item => !item.disabled) ?? null;

  return {
    id: "zen-command-palette",
    role: "dialog",
    query,
    searchInput: {
      id: "zen-command-palette-search",
      role: "combobox",
      value: query,
      autofocus: true,
      ariaControls: "zen-command-palette-results",
      ariaExpanded: "true",
    },
    listbox: {
      id: "zen-command-palette-results",
      role: "listbox",
    },
    selectedItemId: selectedItem?.id ?? null,
    groups: groupItemsByCategory(registry, items),
    items,
    itemById,
    emptyState: {
      visible: items.length === 0,
      l10nId: "zen-command-palette-empty-state",
    },
  };
}

export function getNextCommandPaletteItemId({
  items,
  activeItemId = null,
  direction = 1,
}) {
  const enabledItems = (items ?? []).filter(item => !item.disabled);
  if (!enabledItems.length) {
    return null;
  }

  const activeIndex = enabledItems.findIndex(item => item.id === activeItemId);
  if (activeIndex < 0) {
    return enabledItems[0].id;
  }

  const nextIndex =
    (activeIndex + Math.sign(direction || 1) + enabledItems.length) %
    enabledItems.length;
  return enabledItems[nextIndex].id;
}

export function createCommandPaletteOpenDetail({
  source = "unknown",
  query = "",
  focusSearch = true,
} = {}) {
  return {
    source,
    query,
    focusSearch,
  };
}

export function createCommandPaletteDispatchDetail({ commandId, source = "unknown" }) {
  return {
    commandId,
    source,
  };
}
