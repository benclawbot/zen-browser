import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  buildMoveToWorkspaceMenuModel,
  buildWorkspaceRestorePlan,
  createMoveToWorkspaceAction,
} from "../../src/zen/sessionstore/ZenWorkspaceSyncActions.sys.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

function fakeTab({
  attrs = {},
  pinned = false,
  essential = false,
  url = "https://example.com/path",
  userContextId = 0,
  windowId = "window-a",
} = {}) {
  const attributes = new Map(Object.entries(attrs));
  return {
    pinned,
    essential,
    linkedBrowser: {
      currentURI: { spec: url },
      userContextId,
    },
    ownerGlobal: {
      __SSi: windowId,
    },
    getAttribute(name) {
      return attributes.get(name) ?? "";
    },
    setAttribute(name, value) {
      attributes.set(name, String(value));
    },
    hasAttribute(name) {
      return attributes.has(name);
    },
  };
}

test("buildMoveToWorkspaceMenuModel exposes alternate workspace menu items", () => {
  const tab = fakeTab({
    attrs: { "zen-workspace-id": "space-a" },
    userContextId: 2,
  });

  const model = buildMoveToWorkspaceMenuModel({
    activeWorkspaceId: "space-a",
    selectedTabs: [tab],
    workspaces: [
      { uuid: "space-a", name: "Current" },
      { uuid: "space-b", name: "Research" },
      { uuid: "space-c", label: "Disabled", disabled: true },
    ],
  });

  assert.equal(model.hidden, false);
  assert.equal(model.selectedTabCount, 1);
  assert.deepEqual(
    model.items.map(item => ({
      id: item.id,
      workspaceId: item.workspaceId,
      label: item.label,
      disabled: item.disabled,
      action: item.action,
    })),
    [
      {
        id: "move-to-workspace:space-b",
        workspaceId: "space-b",
        label: "Research",
        disabled: false,
        action: "workspace.move-tabs",
      },
      {
        id: "move-to-workspace:space-c",
        workspaceId: "space-c",
        label: "Disabled",
        disabled: true,
        action: "workspace.move-tabs",
      },
    ]
  );
  assert.equal(model.items[0].detail.targetWorkspaceId, "space-b");
  assert.equal(model.items[0].detail.tabSyncKeys.length, 1);
});

test("createMoveToWorkspaceAction validates target workspace and selected tabs", () => {
  const tab = fakeTab({
    attrs: { "zen-workspace-id": "space-a" },
    url: "https://example.com/one",
  });

  assert.deepEqual(
    createMoveToWorkspaceAction({
      activeWorkspaceId: "space-a",
      targetWorkspaceId: "space-a",
      selectedTabs: [tab],
      workspaces: [{ uuid: "space-a", name: "Current" }],
    }),
    {
      valid: false,
      reason: "same-workspace",
      action: "workspace.move-tabs",
      targetWorkspaceId: "space-a",
    }
  );

  assert.deepEqual(
    createMoveToWorkspaceAction({
      activeWorkspaceId: "space-a",
      targetWorkspaceId: "missing",
      selectedTabs: [tab],
      workspaces: [{ uuid: "space-a", name: "Current" }],
    }),
    {
      valid: false,
      reason: "unknown-workspace",
      action: "workspace.move-tabs",
      targetWorkspaceId: "missing",
    }
  );

  const action = createMoveToWorkspaceAction({
    activeWorkspaceId: "space-a",
    targetWorkspaceId: "space-b",
    selectedTabs: [tab],
    workspaces: [
      { uuid: "space-a", name: "Current" },
      { uuid: "space-b", name: "Research" },
    ],
  });

  assert.equal(action.valid, true);
  assert.equal(action.action, "workspace.move-tabs");
  assert.equal(action.targetWorkspaceName, "Research");
  assert.equal(action.tabs[0].spaceId, "space-a");
  assert.equal(action.tabSyncKeys[0], action.tabs[0].key);
});

test("buildWorkspaceRestorePlan dedupes exact restored tabs without merging scopes", () => {
  const first = fakeTab({
    attrs: { "zen-workspace-id": "space-a" },
    url: "https://example.com/one",
  });
  const duplicate = fakeTab({
    attrs: { "zen-workspace-id": "space-a" },
    url: "https://example.com/one",
  });
  const otherWorkspace = fakeTab({
    attrs: { "zen-workspace-id": "space-b" },
    url: "https://example.com/one",
  });
  const essential = fakeTab({
    attrs: { "zen-workspace-id": "space-a", "zen-essential": "true" },
    url: "https://example.com/one",
  });

  const plan = buildWorkspaceRestorePlan([
    first,
    duplicate,
    otherWorkspace,
    essential,
  ]);

  assert.equal(plan.restore.length, 3);
  assert.equal(plan.duplicates.length, 1);
  assert.deepEqual(
    plan.restore.map(item => [item.workspaceId, item.pinnedKind]),
    [
      ["space-a", "normal"],
      ["space-b", "normal"],
      ["space-a", "essential"],
    ]
  );
  assert.equal(plan.duplicates[0].duplicateOfIndex, 0);
});

test("workspace sync actions are packaged with sessionstore modules", () => {
  const packageJson = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));
  const mozBuild = fs.readFileSync(
    path.join(repoRoot, "src/zen/sessionstore/moz.build"),
    "utf8"
  );

  assert.equal(
    packageJson.scripts["test:workspace-sync-actions"],
    "node --test scripts/tests/test_workspace_sync_actions.mjs"
  );
  assert.match(mozBuild, /ZenWorkspaceSyncActions\.sys\.mjs/);
});
