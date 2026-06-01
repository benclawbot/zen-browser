import assert from "node:assert/strict";
import test from "node:test";

import {
  buildMoveToWorkspaceTargets,
  dedupeWorkspaceSyncTabs,
  mirrorWorkspaceSyncIdentity,
  normalizeWorkspaceSyncTab,
  workspaceSyncKey,
} from "../../src/zen/sessionstore/ZenWorkspaceSyncIdentity.sys.mjs";

function fakeTab({
  attrs = {},
  pinned = false,
  url = "https://example.com/path",
  userContextId = 0,
  windowId = "window-a",
} = {}) {
  const attributes = new Map(Object.entries(attrs));
  return {
    pinned,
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
    hasAttribute(name) {
      return attributes.has(name);
    },
    setAttribute(name, value) {
      attributes.set(name, String(value));
    },
    removeAttribute(name) {
      attributes.delete(name);
    },
    attrs: attributes,
  };
}

test("normalizeWorkspaceSyncTab creates a stable key from workspace, container, URL, pin scope, and window", () => {
  const tab = fakeTab({
    attrs: { "zen-workspace-id": "space-a" },
    pinned: true,
    url: "HTTPS://Example.com:443/docs/?q=Zen#top",
    userContextId: 7,
    windowId: "source-window",
  });

  const identity = normalizeWorkspaceSyncTab(tab);

  assert.deepEqual(identity, {
    spaceId: "space-a",
    userContextId: 7,
    url: "https://example.com/docs/?q=Zen#top",
    pinnedKind: "pinned",
    sourceWindowId: "source-window",
    key:
      "space=space-a|container=7|pin=pinned|window=source-window|url=https%3A%2F%2Fexample.com%2Fdocs%2F%3Fq%3DZen%23top",
  });
  assert.equal(workspaceSyncKey(identity), identity.key);
});

test("dedupeWorkspaceSyncTabs removes exact logical duplicates without merging separate scopes", () => {
  const first = fakeTab({
    attrs: { "zen-workspace-id": "space-a" },
    url: "https://example.com/",
    windowId: "source-window",
  });
  const duplicate = fakeTab({
    attrs: { "zen-workspace-id": "space-a" },
    url: "https://example.com",
    windowId: "source-window",
  });
  const otherSpace = fakeTab({
    attrs: { "zen-workspace-id": "space-b" },
    url: "https://example.com",
    windowId: "source-window",
  });
  const essential = fakeTab({
    attrs: { "zen-workspace-id": "space-a", "zen-essential": "true" },
    url: "https://example.com",
    windowId: "source-window",
  });

  const result = dedupeWorkspaceSyncTabs([first, duplicate, otherSpace, essential]);

  assert.equal(result.unique.length, 3);
  assert.deepEqual(
    result.duplicates.map(item => item.index),
    [1]
  );
  assert.deepEqual(
    result.unique.map(item => normalizeWorkspaceSyncTab(item).pinnedKind),
    ["normal", "normal", "essential"]
  );
});

test("mirrorWorkspaceSyncIdentity writes sync key and missing workspace id to a target tab", () => {
  const source = fakeTab({
    attrs: { "zen-workspace-id": "space-source" },
    userContextId: 4,
    windowId: "source-window",
  });
  const target = fakeTab();

  const identity = mirrorWorkspaceSyncIdentity(source, target);

  assert.equal(target.attrs.get("zen-workspace-id"), "space-source");
  assert.equal(target.attrs.get("zen-workspace-sync-key"), identity.key);
  assert.equal(identity.userContextId, 4);
});

test("buildMoveToWorkspaceTargets hides the command only when there is no alternate workspace", () => {
  assert.deepEqual(
    buildMoveToWorkspaceTargets("space-a", [{ id: "space-a", name: "Current" }]),
    { hidden: true, targets: [] }
  );

  assert.deepEqual(
    buildMoveToWorkspaceTargets("space-a", [
      { id: "space-a", name: "Current" },
      { id: "space-b", name: "Research" },
      { id: "space-c", name: "Writing", disabled: true },
    ]),
    {
      hidden: false,
      targets: [
        { id: "space-b", name: "Research", disabled: false },
        { id: "space-c", name: "Writing", disabled: true },
      ],
    }
  );
});
