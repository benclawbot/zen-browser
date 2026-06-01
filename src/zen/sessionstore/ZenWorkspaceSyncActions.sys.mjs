// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

import {
  buildMoveToWorkspaceTargets,
  dedupeWorkspaceSyncTabs,
  normalizeWorkspaceSyncTab,
} from "./ZenWorkspaceSyncIdentity.sys.mjs";

function workspaceId(workspace) {
  return workspace?.id ?? workspace?.uuid ?? null;
}

function workspaceLabel(workspace) {
  return workspace?.name ?? workspace?.label ?? workspaceId(workspace);
}

function normalizeWorkspaces(workspaces) {
  return (workspaces ?? [])
    .map(workspace => ({
      ...workspace,
      id: workspaceId(workspace),
      name: workspaceLabel(workspace),
    }))
    .filter(workspace => workspace.id);
}

function selectedTabIdentities(selectedTabs) {
  return (selectedTabs ?? []).map(tab => normalizeWorkspaceSyncTab(tab));
}

function workspaceById(workspaces, id) {
  return normalizeWorkspaces(workspaces).find(workspace => workspace.id === id);
}

function invalidAction(reason, targetWorkspaceId) {
  return {
    valid: false,
    reason,
    action: "workspace.move-tabs",
    targetWorkspaceId,
  };
}

export function createMoveToWorkspaceAction({
  activeWorkspaceId,
  targetWorkspaceId,
  selectedTabs = [],
  workspaces = [],
} = {}) {
  if (targetWorkspaceId === activeWorkspaceId) {
    return invalidAction("same-workspace", targetWorkspaceId);
  }

  const targetWorkspace = workspaceById(workspaces, targetWorkspaceId);
  if (!targetWorkspace) {
    return invalidAction("unknown-workspace", targetWorkspaceId);
  }

  if (targetWorkspace.disabled) {
    return invalidAction("disabled-workspace", targetWorkspaceId);
  }

  if (!selectedTabs.length) {
    return invalidAction("no-tabs", targetWorkspaceId);
  }

  const tabs = selectedTabIdentities(selectedTabs);
  return {
    valid: true,
    action: "workspace.move-tabs",
    targetWorkspaceId,
    targetWorkspaceName: targetWorkspace.name,
    sourceWorkspaceId: activeWorkspaceId,
    tabs,
    tabSyncKeys: tabs.map(tab => tab.key),
  };
}

export function buildMoveToWorkspaceMenuModel({
  activeWorkspaceId,
  selectedTabs = [],
  workspaces = [],
} = {}) {
  const normalizedWorkspaces = normalizeWorkspaces(workspaces);
  const targetModel = buildMoveToWorkspaceTargets(
    activeWorkspaceId,
    normalizedWorkspaces
  );

  return {
    hidden: targetModel.hidden,
    selectedTabCount: selectedTabs.length,
    items: targetModel.targets.map(target => ({
      id: `move-to-workspace:${target.id}`,
      workspaceId: target.id,
      label: target.name,
      disabled: target.disabled,
      action: "workspace.move-tabs",
      detail: createMoveToWorkspaceAction({
        activeWorkspaceId,
        targetWorkspaceId: target.id,
        selectedTabs,
        workspaces: normalizedWorkspaces,
      }),
    })),
  };
}

function restoreEntry(tab, index) {
  const identity = normalizeWorkspaceSyncTab(tab);
  return {
    index,
    key: identity.key,
    workspaceId: identity.spaceId,
    userContextId: identity.userContextId,
    pinnedKind: identity.pinnedKind,
    sourceWindowId: identity.sourceWindowId,
    url: identity.url,
  };
}

export function buildWorkspaceRestorePlan(tabs = []) {
  const deduped = dedupeWorkspaceSyncTabs(tabs);
  return {
    restore: deduped.unique.map(tab => restoreEntry(tab, tabs.indexOf(tab))),
    duplicates: deduped.duplicates.map(duplicate => ({
      index: duplicate.index,
      key: duplicate.key,
      duplicateOfIndex: duplicate.firstIndex,
    })),
  };
}

export const ZenWorkspaceSyncActions = {
  buildMoveToWorkspaceMenuModel,
  buildWorkspaceRestorePlan,
  createMoveToWorkspaceAction,
};
