// tutorial-finish-through.ts
//
// Finishing a tutorial step from outside the tick's checks: an NPC's reply
// (`finish_tutorial_step`, see @/Npcs) finishes the `talk` step it waits
// on — and the talk and reach steps before it a player walked past, but
// never a step of knocking dummies down.

import { TUTORIAL_STEPS, getTutorialStepDefinition, tutorialStepIndex } from "@/Tutorial/steps/registry";
import type { TutorialStepId } from "@/Tutorial/steps/TutorialStep";
import { finishStep, type ITutorialStepsOpts } from "./tutorial-steps";

/**
 * Finish a player's tutorial step `step_id` for them — the NPC's reply that
 * a `talk` step waits on (see `@/Npcs`' `finish_tutorial_step`) — and every
 * step before it they have yet to do, as long as each of those is a talk
 * or a reach step (someone who walked past Wren to the Elder is not sent
 * back; nobody skips the training yard). Nothing for a player past the
 * step, or not in the tutorial. Returns whether their place changed.
 */
export function finishTutorialStepThrough(
  opts: Pick<ITutorialStepsOpts, "state" | "log" | "logInventory">,
  uid: string,
  step_id: TutorialStepId,
): boolean {
  const progress = opts.state.tutorial?.progress[uid];
  if (!progress) {
    return false;
  }
  const target: number = tutorialStepIndex(step_id);
  const current: number = tutorialStepIndex(progress.step_id);
  if (target < 0 || current > target) {
    return false;
  }
  for (let index = current; index < target; index++) {
    const kind = TUTORIAL_STEPS[index]!.goal.kind;
    if (kind !== "talk" && kind !== "reach") {
      return false;
    }
  }
  for (let index = current; index <= target; index++) {
    finishStep(opts, uid, progress, getTutorialStepDefinition(progress.step_id));
  }
  opts.log({ kind: "tutorialProgress", uid });
  return true;
}
