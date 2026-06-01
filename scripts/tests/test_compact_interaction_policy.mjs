import assert from "node:assert/strict";
import test from "node:test";

import {
  SIDEBAR_STATES,
  crossedViewportEdge,
  positionInAxisBounds,
  resolveSidebarState,
  shouldKeepSidebarOpenAtEdge,
} from "../../src/zen/compact-mode/ZenCompactInteractionPolicy.mjs";

function rect(left, top, right, bottom) {
  return {
    left,
    top,
    right,
    bottom,
    width: right - left,
    height: bottom - top,
  };
}

function elementWithRect(bounds) {
  return {
    getBoundingClientRect() {
      return bounds;
    },
  };
}

test("resolveSidebarState exposes deterministic compact sidebar states", () => {
  assert.equal(resolveSidebarState({ compactMode: false }).state, SIDEBAR_STATES.normal);
  assert.equal(
    resolveSidebarState({ compactMode: true }).state,
    SIDEBAR_STATES.compactHidden
  );
  assert.equal(
    resolveSidebarState({ compactMode: true, hover: true }).state,
    SIDEBAR_STATES.compactHover
  );
  assert.equal(
    resolveSidebarState({ compactMode: true, userPinnedOpen: true }).state,
    SIDEBAR_STATES.pinnedOpen
  );
});

test("dragging, fullscreen, and split view override ordinary hover state", () => {
  assert.deepEqual(
    resolveSidebarState({ compactMode: true, hover: true, dragging: true }),
    {
      state: SIDEBAR_STATES.dragging,
      keepOpen: true,
      attributes: {
        "zen-compact-sidebar-state": SIDEBAR_STATES.dragging,
        "zen-compact-dragging": "true",
      },
    }
  );
  assert.equal(
    resolveSidebarState({ compactMode: true, hover: true, fullscreen: true }).state,
    SIDEBAR_STATES.fullscreen
  );
  assert.equal(
    resolveSidebarState({ compactMode: true, hover: true, splitView: true }).state,
    SIDEBAR_STATES.splitView
  );
});

test("shouldKeepSidebarOpenAtEdge respects configured edge tolerance and sidebar bounds", () => {
  const viewportRect = rect(0, 0, 1200, 800);
  const sidebarRect = rect(0, 72, 260, 780);

  assert.equal(
    shouldKeepSidebarOpenAtEdge({
      edge: "left",
      pointerX: 3,
      pointerY: 300,
      viewportRect,
      targetRect: sidebarRect,
      tolerance: 7,
    }),
    true
  );
  assert.equal(
    shouldKeepSidebarOpenAtEdge({
      edge: "left",
      pointerX: 24,
      pointerY: 300,
      viewportRect,
      targetRect: sidebarRect,
      tolerance: 7,
    }),
    false
  );
  assert.equal(
    shouldKeepSidebarOpenAtEdge({
      edge: "left",
      pointerX: 3,
      pointerY: 40,
      viewportRect,
      targetRect: sidebarRect,
      tolerance: 7,
    }),
    false
  );
});

test("edge and axis helpers preserve existing compact-mode geometry behavior", () => {
  const viewport = elementWithRect(rect(0, 0, 1200, 800));
  const sidebar = elementWithRect(rect(0, 72, 260, 780));

  assert.equal(crossedViewportEdge(2, 400, { element: viewport }), "left");
  assert.equal(crossedViewportEdge(1196, 400, { element: viewport }), "right");
  assert.equal(crossedViewportEdge(500, 13, { element: viewport }), null);
  assert.equal(positionInAxisBounds("y", sidebar, 2, 70, 7), true);
  assert.equal(positionInAxisBounds("y", sidebar, 2, 40, 7), false);
});
