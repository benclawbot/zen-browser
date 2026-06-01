/* Any copyright is dedicated to the Public Domain.
   https://creativecommons.org/publicdomain/zero/1.0/ */

"use strict";

const {
  buildMoveToWorkspaceMenuModel,
  buildWorkspaceRestorePlan,
  createMoveToWorkspaceAction,
} = ChromeUtils.importESModule(
  "resource:///modules/zen/ZenWorkspaceSyncActions.sys.mjs"
);

function fakeTab(id, attrs = {}) {
  const attributes = new Map(Object.entries(attrs));
  return {
    id,
    getAttribute(name) {
      return attributes.get(name) ?? "";
    },
  };
}

add_task(function test_workspace_context_menu_targets_renderable_actions() {
  const tab = fakeTab("tab-a", {
    "zen-workspace-id": "space-a",
    usercontextid: "3",
  });
  const model = buildMoveToWorkspaceMenuModel({
    activeWorkspaceId: "space-a",
    selectedTabs: [tab],
    workspaces: [
      { uuid: "space-a", name: "Current" },
      { uuid: "space-b", name: "Research" },
    ],
  });

  Assert.equal(model.hidden, false, "context menu should be renderable");
  Assert.equal(model.items.length, 2, "all visible workspaces should render");
  Assert.equal(
    model.items[0].disabled,
    true,
    "current workspace target should be disabled"
  );
  Assert.equal(
    model.items[1].action.targetWorkspaceId,
    "space-b",
    "other workspace action should carry target workspace id"
  );

  const action = createMoveToWorkspaceAction({
    selectedTabs: [tab],
    targetWorkspaceId: "space-b",
    activeWorkspaceId: "space-a",
  });
  Assert.equal(action.valid, true, "move action should be valid");
  Assert.equal(
    action.tabs[0].syncKey.workspaceId,
    "space-a",
    "action should preserve the original workspace sync key"
  );
});

add_task(function test_workspace_restore_plan_keeps_distinct_scopes() {
  const restorePlan = buildWorkspaceRestorePlan([
    {
      id: "one",
      url: "https://example.test/",
      workspaceId: "space-a",
      userContextId: "1",
      pinnedKind: "",
    },
    {
      id: "two",
      url: "https://example.test/",
      workspaceId: "space-b",
      userContextId: "1",
      pinnedKind: "",
    },
    {
      id: "three",
      url: "https://example.test/",
      workspaceId: "space-a",
      userContextId: "1",
      pinnedKind: "essential",
    },
  ]);

  Assert.equal(
    restorePlan.tabsToRestore.length,
    3,
    "restore planning should not merge tabs from different workspaces or pinned scopes"
  );
});

