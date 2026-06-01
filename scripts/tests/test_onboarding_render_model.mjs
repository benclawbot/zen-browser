import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  applyOnboardingChoice,
  buildInitialOnboardingState,
  completeOnboardingStep,
} from "../../src/zen/welcome/ZenOnboardingState.mjs";
import {
  buildOnboardingWelcomeRenderModel,
  createOnboardingWelcomeActionDetail,
  getWelcomeScreenRenderState,
} from "../../src/zen/welcome/ZenOnboardingRenderModel.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");

test("buildOnboardingWelcomeRenderModel creates browser-renderable screen descriptors", () => {
  const state = buildInitialOnboardingState();
  const model = buildOnboardingWelcomeRenderModel(state);

  assert.equal(model.id, "zen-onboarding-welcome");
  assert.equal(model.role, "dialog");
  assert.equal(model.nonBlocking, true);
  assert.equal(model.currentScreenId, "import");
  assert.deepEqual(model.progress, {
    current: 1,
    total: 8,
    percent: 13,
  });

  const first = model.screenById.get("import");
  assert.equal(first.stepIndex, 0);
  assert.equal(first.title, "Import browsing data");
  assert.equal(first.titleL10nId, "zen-onboarding-import-title");
  assert.equal(first.prefKey, "zen.onboarding.import-choice");
  assert.equal(first.actions[0].type, "choice");
  assert.equal(first.actions.at(-1).type, "skip");
  assert.equal(first.actions.at(-1).l10nId, "zen-onboarding-action-skip");
});

test("render model reflects completed steps, selected choices, and next screen", () => {
  let state = buildInitialOnboardingState();
  state = applyOnboardingChoice(state, "sidebar-mode", "compact");
  state = completeOnboardingStep(state, "import");

  const model = buildOnboardingWelcomeRenderModel(state);
  const sidebar = getWelcomeScreenRenderState(model, "sidebar-mode");

  assert.equal(model.currentScreenId, "sidebar-mode");
  assert.equal(model.progress.current, 2);
  assert.equal(sidebar.selectedChoiceId, "compact");
  assert.equal(
    sidebar.actions.find(action => action.id === "sidebar-mode:compact").selected,
    true
  );
});

test("createOnboardingWelcomeActionDetail is stable for choice, skip, and skip-all actions", () => {
  assert.deepEqual(
    createOnboardingWelcomeActionDetail({
      screenId: "privacy",
      action: { type: "choice", choiceId: "strict", prefValue: "strict" },
    }),
    {
      stepId: "privacy",
      type: "choice",
      choiceId: "strict",
      prefValue: "strict",
      skipped: false,
    }
  );
  assert.deepEqual(
    createOnboardingWelcomeActionDetail({
      screenId: "privacy",
      action: { type: "skip" },
    }),
    {
      stepId: "privacy",
      type: "skip",
      choiceId: null,
      prefValue: null,
      skipped: true,
    }
  );
  assert.deepEqual(
    createOnboardingWelcomeActionDetail({
      screenId: "privacy",
      action: { type: "skip-all" },
    }),
    {
      stepId: "all",
      type: "skip-all",
      choiceId: null,
      prefValue: null,
      skipped: true,
    }
  );
});

test("onboarding render model is packaged and connected to ZenWelcome", () => {
  const packageJson = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));
  const jar = fs.readFileSync(path.join(repoRoot, "src/zen/welcome/jar.inc.mn"), "utf8");
  const welcome = fs.readFileSync(path.join(repoRoot, "src/zen/welcome/ZenWelcome.mjs"), "utf8");

  assert.equal(
    packageJson.scripts["test:onboarding-render"],
    "node --test scripts/tests/test_onboarding_render_model.mjs"
  );
  assert.match(jar, /ZenOnboardingRenderModel\.mjs/);
  assert.match(welcome, /ZenOnboardingRenderModel\.mjs/);
  assert.match(welcome, /getOnboardingWelcomeRenderModel/);
});
