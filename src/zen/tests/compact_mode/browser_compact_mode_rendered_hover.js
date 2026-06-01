/* Any copyright is dedicated to the Public Domain.
   https://creativecommons.org/publicdomain/zero/1.0/ */

"use strict";

const { resolveSidebarState } = ChromeUtils.importESModule(
  "chrome://browser/content/zen-components/ZenCompactInteractionPolicy.mjs"
);

add_task(function test_compact_hover_state_is_reflected_on_rendered_sidebar() {
  const state = resolveSidebarState({
    compactEnabled: true,
    hasHover: true,
    isDragging: false,
    isFullscreen: false,
    isSplitView: false,
  });
  const sidebar = document.createElement("vbox");

  sidebar.setAttribute("zen-has-hover", "true");
  sidebar.setAttribute("data-zen-compact-state", state);

  Assert.equal(state, "compact-hover", "hover should keep compact sidebar open");
  Assert.equal(
    sidebar.getAttribute("data-zen-compact-state"),
    "compact-hover",
    "rendered sidebar should expose the compact hover state"
  );
});

add_task(function test_compact_hidden_state_is_reflected_on_rendered_sidebar() {
  const state = resolveSidebarState({
    compactEnabled: true,
    hasHover: false,
    isDragging: false,
    isFullscreen: false,
    isSplitView: false,
  });
  const sidebar = document.createElement("vbox");

  sidebar.removeAttribute("zen-has-hover");
  sidebar.setAttribute("data-zen-compact-state", state);

  Assert.equal(state, "compact-hidden", "compact sidebar should hide without hover");
  Assert.equal(
    sidebar.hasAttribute("zen-has-hover"),
    false,
    "rendered sidebar should not carry stale hover state"
  );
});

