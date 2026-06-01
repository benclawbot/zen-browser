// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

export const ONBOARDING_STATE_VERSION = 1;

export const ONBOARDING_STEPS = [
  {
    id: "import",
    prefKey: "zen.onboarding.import-choice",
  },
  {
    id: "sidebar-mode",
    prefKey: "zen.view.sidebar-expanded",
    choices: {
      compact: false,
      expanded: true,
    },
  },
  {
    id: "workspaces",
    prefKey: "zen.onboarding.workspace-preset",
  },
  {
    id: "theme",
    prefKey: "zen.onboarding.theme-choice",
  },
  {
    id: "compact-mode",
    prefKey: "zen.view.compact.enable-at-startup",
    choices: {
      disabled: false,
      enabled: true,
    },
  },
  {
    id: "privacy",
    prefKey: "zen.onboarding.privacy-preset",
  },
  {
    id: "keyboard",
    prefKey: "zen.keyboard.shortcuts.preset",
  },
  {
    id: "essentials",
    prefKey: "zen.onboarding.essentials-choice",
  },
];

function cloneState(state) {
  return {
    version: state.version ?? ONBOARDING_STATE_VERSION,
    completed: Boolean(state.completed),
    steps: (state.steps ?? ONBOARDING_STEPS).map(step => ({ ...step })),
    completedStepIds: [...(state.completedStepIds ?? [])],
    choices: { ...(state.choices ?? {}) },
    prefWrites: { ...(state.prefWrites ?? {}) },
    dismissedNudges: [...(state.dismissedNudges ?? [])],
  };
}

export function buildInitialOnboardingState(existing = {}) {
  const state = cloneState({
    version: ONBOARDING_STATE_VERSION,
    completed: false,
    steps: ONBOARDING_STEPS,
    completedStepIds: [],
    choices: {},
    prefWrites: {},
    dismissedNudges: [],
    ...existing,
  });
  state.completed = isOnboardingComplete(state);
  return state;
}

function stepIds(state) {
  return new Set(state.steps.map(step => step.id));
}

export function isOnboardingComplete(state) {
  const ids = stepIds(state);
  const completed = new Set(state.completedStepIds ?? []);
  return ids.size > 0 && [...ids].every(id => completed.has(id));
}

export function nextIncompleteOnboardingStep(state) {
  const completed = new Set(state.completedStepIds ?? []);
  return state.steps.find(step => !completed.has(step.id)) ?? null;
}

export function completeOnboardingStep(state, stepId, { skipped = false } = {}) {
  const next = cloneState(state);
  const ids = stepIds(next);

  if (stepId === "all") {
    next.completedStepIds = [...ids];
    next.steps = next.steps.map(step => ({ ...step, skipped }));
  } else {
    if (!ids.has(stepId)) {
      throw new Error(`Unknown onboarding step: ${stepId}`);
    }
    if (!next.completedStepIds.includes(stepId)) {
      next.completedStepIds.push(stepId);
    }
    next.steps = next.steps.map(step =>
      step.id === stepId ? { ...step, skipped } : step
    );
  }

  next.completed = isOnboardingComplete(next);
  return next;
}

export function applyOnboardingChoice(state, stepId, choice) {
  const next = cloneState(state);
  const step = next.steps.find(item => item.id === stepId);
  if (!step) {
    throw new Error(`Unknown onboarding step: ${stepId}`);
  }

  next.choices[stepId] = choice;
  if (step.prefKey) {
    next.prefWrites[step.prefKey] = Object.hasOwn(step.choices ?? {}, choice)
      ? step.choices[choice]
      : choice;
  }

  return next;
}

export function dismissOnboardingNudge(state, nudgeId) {
  if (!nudgeId) {
    throw new Error("Onboarding nudge id is required");
  }
  const next = cloneState(state);
  if (!next.dismissedNudges.includes(nudgeId)) {
    next.dismissedNudges.push(nudgeId);
  }
  return next;
}

export function serializeOnboardingState(state) {
  const next = cloneState(state);
  return {
    version: next.version,
    completed: isOnboardingComplete(next),
    completedStepIds: [...new Set(next.completedStepIds)].sort(),
    choices: next.choices,
    prefWrites: next.prefWrites,
    dismissedNudges: [...new Set(next.dismissedNudges)].sort(),
  };
}
