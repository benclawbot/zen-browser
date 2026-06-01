import assert from "node:assert/strict";
import test from "node:test";

import {
  applyOnboardingChoice,
  buildInitialOnboardingState,
  completeOnboardingStep,
  dismissOnboardingNudge,
} from "../../src/zen/welcome/ZenOnboardingState.mjs";
import {
  buildOnboardingFlow,
  getVisibleOnboardingNudges,
  shouldShowOnboarding,
} from "../../src/zen/welcome/ZenOnboardingFlow.mjs";

test("buildOnboardingFlow exposes skippable screens for every first-run setup step", () => {
  const state = buildInitialOnboardingState();
  const flow = buildOnboardingFlow(state);

  assert.deepEqual(
    flow.screens.map(screen => screen.id),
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
  assert.equal(flow.nonBlocking, true);
  assert.equal(flow.currentScreen.id, "import");
  assert.ok(flow.screens.every(screen => screen.canSkip));
});

test("compact mode onboarding choice writes the existing startup pref", () => {
  let state = buildInitialOnboardingState();
  state = applyOnboardingChoice(state, "compact-mode", "enabled");

  assert.equal(state.choices["compact-mode"], "enabled");
  assert.equal(state.prefWrites["zen.view.compact.enable-at-startup"], true);

  const flow = buildOnboardingFlow(state);
  const compactScreen = flow.screenById.get("compact-mode");
  assert.deepEqual(
    compactScreen.choices.map(choice => [choice.id, choice.prefValue]),
    [
      ["disabled", false],
      ["enabled", true],
    ]
  );
});

test("shouldShowOnboarding is false after completion and for blocked window contexts", () => {
  const state = completeOnboardingStep(buildInitialOnboardingState(), "all");

  assert.equal(shouldShowOnboarding(state, { freshProfile: true }), false);
  assert.equal(
    shouldShowOnboarding(buildInitialOnboardingState(), { privateWindow: true }),
    false
  );
  assert.equal(
    shouldShowOnboarding(buildInitialOnboardingState(), { freshProfile: true }),
    true
  );
});

test("getVisibleOnboardingNudges is feature-owned and honors permanent dismissal", () => {
  let state = buildInitialOnboardingState();
  state = dismissOnboardingNudge(state, "glance");

  const nudges = getVisibleOnboardingNudges(state, {
    glanceAvailable: true,
    splitViewCandidateTabs: 2,
    liveFoldersAvailable: true,
  });

  assert.deepEqual(
    nudges.map(nudge => [nudge.id, nudge.ownerFeature]),
    [
      ["split-view", "split-view"],
      ["live-folders", "live-folders"],
    ]
  );
});
