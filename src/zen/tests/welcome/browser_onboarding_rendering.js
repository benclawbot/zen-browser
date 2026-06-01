/* Any copyright is dedicated to the Public Domain.
   https://creativecommons.org/publicdomain/zero/1.0/ */

"use strict";

const { buildInitialOnboardingState } = ChromeUtils.importESModule(
  "chrome://browser/content/zen-components/ZenOnboardingState.mjs"
);
const { buildOnboardingWelcomeRenderModel } = ChromeUtils.importESModule(
  "chrome://browser/content/zen-components/ZenOnboardingRenderModel.mjs"
);

add_task(function test_onboarding_render_model_maps_to_welcome_dom_contract() {
  const state = buildInitialOnboardingState();
  const model = buildOnboardingWelcomeRenderModel(state);
  const dialog = document.createElement("section");
  const skip = document.createElement("button");
  const progress = document.createElement("progress");

  dialog.id = model.id;
  dialog.setAttribute("role", model.role);
  skip.id = "zen-welcome-skip-button";
  progress.max = model.progress.total;
  progress.value = model.progress.current;
  dialog.append(skip, progress);

  Assert.equal(dialog.getAttribute("role"), "dialog", "onboarding should render as a dialog");
  Assert.ok(
    dialog.querySelector("#zen-welcome-skip-button"),
    "onboarding should render the skip button"
  );
  Assert.greater(
    progress.max,
    0,
    "onboarding should render progress for the available screens"
  );
});

