// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

import {
  isOnboardingComplete,
  nextIncompleteOnboardingStep,
} from "./ZenOnboardingState.mjs";

const SCREEN_DEFINITIONS = [
  {
    id: "import",
    title: "Import browsing data",
    featureIds: ["import"],
    choices: [
      { id: "skip", label: "Skip", prefValue: "skip" },
      { id: "firefox", label: "Firefox", prefValue: "firefox" },
      { id: "chromium", label: "Chromium", prefValue: "chromium" },
    ],
  },
  {
    id: "sidebar-mode",
    title: "Choose sidebar density",
    featureIds: ["sidebar"],
    choices: [
      { id: "compact", label: "Compact", prefValue: false },
      { id: "expanded", label: "Expanded", prefValue: true },
    ],
  },
  {
    id: "workspaces",
    title: "Set up workspaces",
    featureIds: ["workspaces"],
    choices: [
      { id: "personal-work", label: "Personal and work", prefValue: "personal-work" },
      { id: "blank", label: "Start blank", prefValue: "blank" },
    ],
  },
  {
    id: "theme",
    title: "Pick a theme",
    featureIds: ["theme"],
    choices: [
      { id: "system", label: "System", prefValue: "system" },
      { id: "dark", label: "Dark", prefValue: "dark" },
      { id: "light", label: "Light", prefValue: "light" },
    ],
  },
  {
    id: "compact-mode",
    title: "Compact mode",
    featureIds: ["compact-mode"],
    choices: [
      { id: "disabled", label: "Off", prefValue: false },
      { id: "enabled", label: "On", prefValue: true },
    ],
  },
  {
    id: "privacy",
    title: "Privacy defaults",
    featureIds: ["privacy"],
    choices: [
      { id: "balanced", label: "Balanced", prefValue: "balanced" },
      { id: "strict", label: "Strict", prefValue: "strict" },
    ],
  },
  {
    id: "keyboard",
    title: "Keyboard preset",
    featureIds: ["keyboard-shortcuts"],
    choices: [
      { id: "default", label: "Default", prefValue: "default" },
      { id: "vim", label: "Vim-style", prefValue: "vim" },
    ],
  },
  {
    id: "essentials",
    title: "Essentials",
    featureIds: ["essentials"],
    choices: [
      { id: "suggested", label: "Suggested", prefValue: "suggested" },
      { id: "empty", label: "Start empty", prefValue: "empty" },
    ],
  },
];

const NUDGES = [
  {
    id: "glance",
    ownerFeature: "glance",
    predicate: context => Boolean(context.glanceAvailable),
  },
  {
    id: "split-view",
    ownerFeature: "split-view",
    predicate: context => Number(context.splitViewCandidateTabs ?? 0) >= 2,
  },
  {
    id: "live-folders",
    ownerFeature: "live-folders",
    predicate: context => Boolean(context.liveFoldersAvailable),
  },
];

function screenForStep(step) {
  const definition =
    SCREEN_DEFINITIONS.find(screen => screen.id === step.id) ?? {
      id: step.id,
      title: step.id,
      featureIds: [step.id],
      choices: [],
    };

  return {
    ...definition,
    canSkip: true,
    prefKey: step.prefKey ?? null,
    choices: definition.choices.map(choice => ({ ...choice })),
  };
}

export function buildOnboardingFlow(state) {
  const screens = state.steps.map(screenForStep);
  const currentStep = nextIncompleteOnboardingStep(state);
  const currentScreen = currentStep
    ? screens.find(screen => screen.id === currentStep.id) ?? null
    : null;

  return {
    nonBlocking: true,
    completed: isOnboardingComplete(state),
    currentScreen,
    screens,
    screenById: new Map(screens.map(screen => [screen.id, screen])),
  };
}

export function shouldShowOnboarding(
  state,
  { freshProfile = false, privateWindow = false, restoredSession = false } = {}
) {
  if (privateWindow || restoredSession || isOnboardingComplete(state)) {
    return false;
  }
  return Boolean(freshProfile);
}

export function getVisibleOnboardingNudges(state, context = {}) {
  const dismissed = new Set(state.dismissedNudges ?? []);
  return NUDGES.filter(
    nudge => !dismissed.has(nudge.id) && nudge.predicate(context)
  ).map(nudge => ({
    id: nudge.id,
    ownerFeature: nudge.ownerFeature,
  }));
}
