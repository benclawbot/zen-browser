import assert from "node:assert/strict";
import test from "node:test";

import {
  applyOnboardingChoice,
  buildInitialOnboardingState,
  completeOnboardingStep,
  dismissOnboardingNudge,
  isOnboardingComplete,
  nextIncompleteOnboardingStep,
  serializeOnboardingState,
} from "../../src/zen/welcome/ZenOnboardingState.mjs";

test("initial onboarding state defines the expected setup steps", () => {
  const state = buildInitialOnboardingState();

  assert.deepEqual(
    state.steps.map(step => step.id),
    [
      "import",
      "sidebar-mode",
      "workspaces",
      "theme",
      "compact-mode",
      "privacy",
      "keyboard",
      "essentials",
    ]
  );
  assert.equal(state.completed, false);
  assert.equal(nextIncompleteOnboardingStep(state).id, "import");
});

test("completing steps advances next incomplete step and completion state", () => {
  let state = buildInitialOnboardingState();

  for (const step of state.steps) {
    state = completeOnboardingStep(state, step.id);
  }

  assert.equal(isOnboardingComplete(state), true);
  assert.equal(nextIncompleteOnboardingStep(state), null);
});

test("skipping onboarding marks every step skipped and completed", () => {
  const state = buildInitialOnboardingState();
  const skipped = completeOnboardingStep(state, "all", { skipped: true });

  assert.equal(skipped.completed, true);
  assert.equal(skipped.steps.every(step => step.skipped), true);
  assert.equal(skipped.completedStepIds.length, skipped.steps.length);
});

test("choices are stored with matching pref writes for existing settings", () => {
  let state = buildInitialOnboardingState();
  state = applyOnboardingChoice(state, "sidebar-mode", "compact");
  state = applyOnboardingChoice(state, "privacy", "strict");
  state = applyOnboardingChoice(state, "keyboard", "vim");

  assert.deepEqual(state.choices, {
    "sidebar-mode": "compact",
    privacy: "strict",
    keyboard: "vim",
  });
  assert.deepEqual(state.prefWrites, {
    "zen.view.sidebar-expanded": false,
    "zen.onboarding.privacy-preset": "strict",
    "zen.keyboard.shortcuts.preset": "vim",
  });
});

test("dismissed nudges are stable and serialized without duplicates", () => {
  let state = buildInitialOnboardingState();
  state = dismissOnboardingNudge(state, "glance");
  state = dismissOnboardingNudge(state, "glance");
  state = dismissOnboardingNudge(state, "split-view");

  const serialized = serializeOnboardingState(state);

  assert.deepEqual(serialized.dismissedNudges, ["glance", "split-view"]);
  assert.equal(serialized.version, 1);
});
