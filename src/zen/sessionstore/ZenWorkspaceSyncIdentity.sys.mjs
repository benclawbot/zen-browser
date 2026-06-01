/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

const DEFAULT_SPACE_ID = "default";
const DEFAULT_WINDOW_ID = "unknown-window";
const DEFAULT_URL = "about:blank";

function getAttribute(item, name) {
  if (!item) {
    return "";
  }
  if (typeof item.getAttribute === "function") {
    return item.getAttribute(name) || "";
  }
  return item.attrs?.get?.(name) ?? item.attributes?.[name] ?? "";
}

function hasAttribute(item, name) {
  if (!item) {
    return false;
  }
  if (typeof item.hasAttribute === "function") {
    return item.hasAttribute(name);
  }
  return Boolean(item.attrs?.has?.(name) || item.attributes?.[name]);
}

function setAttribute(item, name, value) {
  if (typeof item?.setAttribute === "function") {
    item.setAttribute(name, value);
  }
}

function firstNonEmpty(...values) {
  for (const value of values) {
    if (value !== null && value !== undefined && String(value).length) {
      return value;
    }
  }
  return null;
}

function normalizeUrl(url) {
  const value = String(url || DEFAULT_URL).trim() || DEFAULT_URL;
  try {
    return new URL(value).href;
  } catch {
    return value;
  }
}

function activeHistoryEntry(tab) {
  const history = tab?.history ?? tab?._zenPinnedInitialState?.entry;
  if (history?.url) {
    return history;
  }
  const entries = tab?.state?.entries ?? tab?._zenPinnedInitialState?.entries;
  if (!Array.isArray(entries) || !entries.length) {
    return null;
  }
  const index = Math.max(
    0,
    Math.min((tab?.state?.index ?? entries.length) - 1, entries.length - 1)
  );
  return entries[index] ?? entries[0];
}

function tabUrl(tab) {
  return firstNonEmpty(
    tab?.url,
    tab?.linkedBrowser?.currentURI?.spec,
    tab?.currentURI?.spec,
    activeHistoryEntry(tab)?.url,
    getAttribute(tab, "href"),
    DEFAULT_URL
  );
}

function userContextId(tab) {
  const raw = firstNonEmpty(
    tab?.userContextId,
    tab?.linkedBrowser?.userContextId,
    getAttribute(tab, "usercontextid"),
    getAttribute(tab, "data-usercontextid"),
    0
  );
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

function pinnedKind(tab) {
  if (tab?.essential || hasAttribute(tab, "zen-essential")) {
    return "essential";
  }
  if (tab?.pinned) {
    return "pinned";
  }
  return "normal";
}

export function workspaceSyncKey(identity) {
  return [
    `space=${identity.spaceId || DEFAULT_SPACE_ID}`,
    `container=${identity.userContextId ?? 0}`,
    `pin=${identity.pinnedKind || "normal"}`,
    `window=${identity.sourceWindowId || DEFAULT_WINDOW_ID}`,
    `url=${encodeURIComponent(normalizeUrl(identity.url))}`,
  ].join("|");
}

export function normalizeWorkspaceSyncTab(tab, options = {}) {
  const identity = {
    spaceId:
      firstNonEmpty(
        options.spaceId,
        tab?.spaceId,
        tab?.workspaceId,
        getAttribute(tab, "zen-workspace-id"),
        DEFAULT_SPACE_ID
      ) ?? DEFAULT_SPACE_ID,
    userContextId: options.userContextId ?? userContextId(tab),
    url: normalizeUrl(firstNonEmpty(options.url, tabUrl(tab), DEFAULT_URL)),
    pinnedKind: options.pinnedKind ?? pinnedKind(tab),
    sourceWindowId:
      firstNonEmpty(
        options.sourceWindowId,
        tab?.sourceWindowId,
        tab?.ownerGlobal?.__SSi,
        tab?.windowId,
        DEFAULT_WINDOW_ID
      ) ?? DEFAULT_WINDOW_ID,
  };
  return {
    ...identity,
    key: workspaceSyncKey(identity),
  };
}

export function dedupeWorkspaceSyncTabs(tabs) {
  const seen = new Map();
  const unique = [];
  const duplicates = [];

  tabs.forEach((tab, index) => {
    const identity = normalizeWorkspaceSyncTab(tab);
    if (seen.has(identity.key)) {
      duplicates.push({
        item: tab,
        index,
        key: identity.key,
        firstIndex: seen.get(identity.key),
      });
      return;
    }
    seen.set(identity.key, index);
    unique.push(tab);
  });

  return { unique, duplicates };
}

export function mirrorWorkspaceSyncIdentity(sourceTab, targetTab, options = {}) {
  const identity = normalizeWorkspaceSyncTab(sourceTab, options);
  const targetSpaceId = getAttribute(targetTab, "zen-workspace-id");

  if (!targetSpaceId && identity.spaceId) {
    setAttribute(targetTab, "zen-workspace-id", identity.spaceId);
  }
  setAttribute(targetTab, "zen-workspace-sync-key", identity.key);

  return identity;
}

export function buildMoveToWorkspaceTargets(activeWorkspaceId, workspaces = []) {
  const targets = workspaces
    .filter(workspace => workspace?.id && workspace.id !== activeWorkspaceId)
    .map(workspace => ({
      id: workspace.id,
      name: workspace.name ?? workspace.label ?? workspace.id,
      disabled: Boolean(workspace.disabled),
    }));

  return {
    hidden: targets.length === 0,
    targets,
  };
}

export const ZenWorkspaceSyncIdentity = {
  buildMoveToWorkspaceTargets,
  dedupeWorkspaceSyncTabs,
  mirrorWorkspaceSyncIdentity,
  normalizeWorkspaceSyncTab,
  workspaceSyncKey,
};
