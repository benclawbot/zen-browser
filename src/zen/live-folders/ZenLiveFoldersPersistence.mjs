// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

export const DEFAULT_LIVE_FOLDER_FETCH_INTERVAL = 30 * 60 * 1000;

function objectValue(value) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value
    : {};
}

function positiveFiniteNumber(value, fallback) {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

function scopedCompositeIds(folderId, values) {
  const prefix = `${folderId}:`;
  const seen = new Set();
  const scoped = [];

  for (const value of values ?? []) {
    if (typeof value !== "string" || !value.startsWith(prefix)) {
      continue;
    }
    if (seen.has(value)) {
      continue;
    }
    seen.add(value);
    scoped.push(value);
  }

  return scoped;
}

export function normalizeLiveFolderState(
  state = {},
  { defaultInterval = DEFAULT_LIVE_FOLDER_FETCH_INTERVAL } = {}
) {
  const normalized = {
    ...objectValue(state),
  };

  normalized.interval = positiveFiniteNumber(normalized.interval, defaultInterval);
  normalized.lastFetched = positiveFiniteNumber(normalized.lastFetched, 0);
  normalized.options = {
    ...objectValue(normalized.options),
  };

  return normalized;
}

export function serializeLiveFolderState(state) {
  return {
    state: normalizeLiveFolderState(state),
  };
}

export function normalizeLiveFolderTabsState(tabsState = [], folderId = null) {
  const seen = new Set();
  const normalized = [];
  const prefix = folderId ? `${folderId}:` : null;

  for (const item of tabsState ?? []) {
    if (!item || typeof item.itemId !== "string") {
      continue;
    }
    if (prefix && !item.itemId.startsWith(prefix)) {
      continue;
    }
    if (seen.has(item.itemId)) {
      continue;
    }
    seen.add(item.itemId);
    normalized.push({
      itemId: item.itemId,
      label: item.label ?? null,
    });
  }

  return normalized;
}

export function collectLiveFolderTabsState(folder, folderId) {
  const tabs = Array.isArray(folder?.tabs) ? folder.tabs : [];
  return normalizeLiveFolderTabsState(
    tabs.map(tab => ({
      itemId: tab.getAttribute?.("zen-live-folder-item-id"),
      label: tab.getAttribute?.("zen-show-sublabel"),
    })),
    folderId
  );
}

export function buildLiveFoldersPersistedState({
  liveFolders,
  dismissedItems = [],
  getFolderForLiveFolder,
}) {
  const entries = [];

  for (const [id, liveFolder] of liveFolders ?? []) {
    const folder = getFolderForLiveFolder?.(liveFolder);
    if (!folder) {
      return null;
    }

    const tabsState = collectLiveFolderTabsState(folder, id);
    liveFolder.tabsState = tabsState;

    entries.push({
      id,
      type: liveFolder.constructor.type,
      data: liveFolder.serialize(),
      dismissedItems: scopedCompositeIds(id, dismissedItems),
      tabsState,
    });
  }

  return entries;
}

function providerForType(providers, type) {
  if (providers instanceof Map) {
    return providers.get(type);
  }
  return providers?.[type] ?? null;
}

function folderForId(folders, id) {
  return (folders ?? []).find(folder => folder?.id === id) ?? null;
}

export function normalizePersistedLiveFolderEntry(
  entry,
  { providers, folders } = {}
) {
  if (!entry || typeof entry.id !== "string" || typeof entry.type !== "string") {
    return null;
  }

  const ProviderClass = providerForType(providers, entry.type);
  if (!ProviderClass) {
    return null;
  }

  const folder = folderForId(folders, entry.id);
  if (!folder) {
    return null;
  }

  return {
    id: entry.id,
    type: entry.type,
    ProviderClass,
    folder,
    state: normalizeLiveFolderState(entry.data?.state),
    dismissedItems: scopedCompositeIds(entry.id, entry.dismissedItems),
    tabsState: normalizeLiveFolderTabsState(entry.tabsState, entry.id),
  };
}
