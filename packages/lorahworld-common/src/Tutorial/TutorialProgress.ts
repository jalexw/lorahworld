// TutorialProgress.ts
//
// How far one character has got through the tutorial: the step they are on
// and, for a step that asks them to knock training dummies down, how many
// they have so far. Kept in the tutorial world's game state per player
// (`TutorialState`), carried out with the rest of what they have when they
// leave partway (`PersistedCharacterState.tutorial`), and announced to them
// on the `tutorialStatus` event.

import type { z as zod } from "zod";
import {
  RETIRED_TUTORIAL_STEP_IDS,
  tutorialStepIds,
  type TutorialStepId,
} from "./steps/TutorialStep";
import { FIRST_TUTORIAL_STEP_ID } from "./steps/registry";

/** A saved step id as it reads now: a retired step's successor, or itself. */
function currentTutorialStepId(value: unknown): unknown {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(RETIRED_TUTORIAL_STEP_IDS, value)
    ? RETIRED_TUTORIAL_STEP_IDS[value]
    : value;
}

export function createTutorialProgressSchema(z: typeof zod) {
  return z
    .object({
      // A save made on a step since retired resumes at its successor
      step_id: z.preprocess(currentTutorialStepId, z.enum(tutorialStepIds)),
      /** Dummies knocked down while on the current step. */
      defeated: z.number().int().nonnegative(),
    })
    .required({ step_id: true, defeated: true })
    .strict();
}

export type TutorialProgress = zod.infer<ReturnType<typeof createTutorialProgressSchema>>;

/** Where a character who has never been in the tutorial starts. */
export function createTutorialProgress(step_id: TutorialStepId = FIRST_TUTORIAL_STEP_ID): TutorialProgress {
  return { step_id, defeated: 0 };
}
