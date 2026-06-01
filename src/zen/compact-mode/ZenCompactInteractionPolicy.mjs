/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this file,
 * You can obtain one at http://mozilla.org/MPL/2.0/. */

export const SIDEBAR_STATES = {
  normal: "normal",
  compactHidden: "compact-hidden",
  compactHover: "compact-hover",
  pinnedOpen: "pinned-open",
  dragging: "dragging",
  fullscreen: "fullscreen",
  splitView: "split-view",
};

const KEEP_OPEN_STATES = new Set([
  SIDEBAR_STATES.normal,
  SIDEBAR_STATES.compactHover,
  SIDEBAR_STATES.pinnedOpen,
  SIDEBAR_STATES.dragging,
  SIDEBAR_STATES.splitView,
]);

function attributesForState(state) {
  const attributes = {
    "zen-compact-sidebar-state": state,
  };
  if (state === SIDEBAR_STATES.dragging) {
    attributes["zen-compact-dragging"] = "true";
  }
  return attributes;
}

export function resolveSidebarState({
  compactMode = false,
  hover = false,
  userPinnedOpen = false,
  dragging = false,
  fullscreen = false,
  splitView = false,
} = {}) {
  let state = SIDEBAR_STATES.normal;

  if (fullscreen) {
    state = SIDEBAR_STATES.fullscreen;
  } else if (splitView) {
    state = SIDEBAR_STATES.splitView;
  } else if (dragging) {
    state = SIDEBAR_STATES.dragging;
  } else if (userPinnedOpen) {
    state = SIDEBAR_STATES.pinnedOpen;
  } else if (compactMode && hover) {
    state = SIDEBAR_STATES.compactHover;
  } else if (compactMode) {
    state = SIDEBAR_STATES.compactHidden;
  }

  return {
    state,
    keepOpen: KEEP_OPEN_STATES.has(state),
    attributes: attributesForState(state),
  };
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(value, max));
}

function boxFromElement(element) {
  return element?.getBoundingClientRect?.();
}

export function crossedViewportEdge(posX, posY, { element, maxDistance = 10 } = {}) {
  const targetBox = boxFromElement(element);
  if (!targetBox) {
    return null;
  }
  const x = clamp(posX, targetBox.left, targetBox.right);
  const y = clamp(posY, targetBox.top, targetBox.bottom);

  return ["top", "bottom", "left", "right"].find((edge, index) => {
    const distance = Math.abs((index < 2 ? y : x) - targetBox[edge]);
    return distance <= maxDistance;
  }) ?? null;
}

export function positionInAxisBounds(axis = "x", element, x, y, error = 0) {
  const box = boxFromElement(element);
  if (!box) {
    return false;
  }
  if (axis === "y") {
    return box.top - error < y && y < box.bottom + error;
  }
  return box.left - error < x && x < box.right + error;
}

export function shouldKeepSidebarOpenAtEdge({
  edge,
  pointerX,
  pointerY,
  viewportRect,
  targetRect,
  tolerance = 7,
}) {
  if (!edge || !viewportRect || !targetRect) {
    return false;
  }

  const edgeDistance = {
    left: Math.abs(pointerX - viewportRect.left),
    right: Math.abs(pointerX - viewportRect.right),
    top: Math.abs(pointerY - viewportRect.top),
    bottom: Math.abs(pointerY - viewportRect.bottom),
  }[edge];

  if (typeof edgeDistance !== "number" || edgeDistance > tolerance) {
    return false;
  }

  if (edge === "left" || edge === "right") {
    return (
      targetRect.top - tolerance < pointerY &&
      pointerY < targetRect.bottom + tolerance
    );
  }
  return (
    targetRect.left - tolerance < pointerX &&
    pointerX < targetRect.right + tolerance
  );
}

export const ZenCompactInteractionPolicy = {
  SIDEBAR_STATES,
  crossedViewportEdge,
  positionInAxisBounds,
  resolveSidebarState,
  shouldKeepSidebarOpenAtEdge,
};
