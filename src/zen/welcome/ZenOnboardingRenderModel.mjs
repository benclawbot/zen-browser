// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

import { buildOnboardingFlow } from "./ZenOnboardingFlow.mjs";

function titleL10nId(screenId) {
  return `zen-onboarding-${screenId}-title`;
}

function choiceAction(screen, choice, selectedChoiceId) {
  return {
    id: `${screen.id}:${choice.id}`,
    type: "choice",
    choiceId: choice.id,
    label: choice.label,
    prefValue: choice.prefValue,
    selected: selectedChoiceId === choice.id,
    l10nId: `zen-onboarding-${screen.id}-${choice.id}`,
  };
}

function skipAction(screen) {
  return {
    id: `${screen.id}:skip`,
    type: "skip",
    choiceId: null,
    label: "Skip",
    prefValue: null,
    selected: false,
    l10nId: "zen-onboarding-action-skip",
  };
}

function renderScreen(screen, state, index) {
  const selectedChoiceId = state.choices?.[screen.id] ?? null;
  return {
    id: screen.id,
    role: "group",
    stepIndex: index,
    title: screen.title,
    titleL10nId: titleL10nId(screen.id),
    prefKey: screen.prefKey,
    featureIds: [...screen.featureIds],
    selectedChoiceId,
    completed: state.completedStepIds?.includes(screen.id) ?? false,
    canSkip: Boolean(screen.canSkip),
    actions: [
      ...screen.choices.map(choice =>
        choiceAction(screen, choice, selectedChoiceId)
      ),
      skipAction(screen),
    ],
  };
}

export function buildOnboardingWelcomeRenderModel(state, { flow = null } = {}) {
  const onboardingFlow = flow ?? buildOnboardingFlow(state);
  const screens = onboardingFlow.screens.map((screen, index) =>
    renderScreen(screen, state, index)
  );
  const currentIndex = onboardingFlow.currentScreen
    ? screens.findIndex(screen => screen.id === onboardingFlow.currentScreen.id)
    : -1;
  const current = currentIndex < 0 ? screens.length : currentIndex + 1;
  const total = screens.length;

  return {
    id: "zen-onboarding-welcome",
    role: "dialog",
    nonBlocking: onboardingFlow.nonBlocking,
    completed: onboardingFlow.completed,
    currentScreenId: onboardingFlow.currentScreen?.id ?? null,
    screens,
    screenById: new Map(screens.map(screen => [screen.id, screen])),
    progress: {
      current,
      total,
      percent: total ? Math.round((current / total) * 100) : 100,
    },
    actions: [
      {
        id: "skip-all",
        type: "skip-all",
        l10nId: "zen-onboarding-action-skip-all",
      },
    ],
  };
}

export function getWelcomeScreenRenderState(model, screenId) {
  return model.screenById.get(screenId) ?? null;
}

export function createOnboardingWelcomeActionDetail({ screenId, action }) {
  const skipAll = action.type === "skip-all";
  const skip = action.type === "skip" || skipAll;
  return {
    stepId: skipAll ? "all" : screenId,
    type: action.type,
    choiceId: action.choiceId ?? null,
    prefValue: action.prefValue ?? null,
    skipped: skip,
  };
}
