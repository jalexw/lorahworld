// registry.ts
//
// The tutorial's steps in the order they are taken (see `TutorialStep.ts`).

import type { ITutorialStepDefinition, TutorialStepId } from "./TutorialStep";
import { WAKE_TUTORIAL_STEP } from "./wake";
import { ELDER_TUTORIAL_STEP } from "./elder";
import { JUMP_TUTORIAL_STEP } from "./jump";
import { ARM_TUTORIAL_STEP } from "./arm";
import { FIGHT_TUTORIAL_STEP } from "./fight";
import { SEER_TUTORIAL_STEP } from "./seer";
import { RIFT_TUTORIAL_STEP } from "./rift";

export const TUTORIAL_STEPS: readonly ITutorialStepDefinition[] = [
  WAKE_TUTORIAL_STEP,
  ELDER_TUTORIAL_STEP,
  JUMP_TUTORIAL_STEP,
  ARM_TUTORIAL_STEP,
  FIGHT_TUTORIAL_STEP,
  SEER_TUTORIAL_STEP,
  RIFT_TUTORIAL_STEP,
];

/** The first step a new character is given. */
export const FIRST_TUTORIAL_STEP_ID: TutorialStepId = TUTORIAL_STEPS[0]!.step_id;

export function getTutorialStepDefinition(step_id: TutorialStepId): ITutorialStepDefinition {
  const definition = TUTORIAL_STEPS.find((step) => step.step_id === step_id);
  if (!definition) {
    throw new Error(`Unknown tutorial step: '${String(step_id)}'`);
  }
  return definition;
}

/** Where a step falls in the tutorial (0 for the first). */
export function tutorialStepIndex(step_id: TutorialStepId): number {
  return TUTORIAL_STEPS.findIndex((step) => step.step_id === step_id);
}

/** The step after this one, or null after the last. */
export function nextTutorialStepId(step_id: TutorialStepId): TutorialStepId | null {
  return TUTORIAL_STEPS[tutorialStepIndex(step_id) + 1]?.step_id ?? null;
}
