// tutorial-status.ts
//
// What the tutorial panel says, from the server's latest tutorialStatus and
// the tutorial step registry: which step of how many, its title, its
// directions worded for the way the player plays (keyboard and mouse, or
// the touch controls), and — for a step of knocking training dummies down
// — how many they have so far. Pure, so it is tested without a DOM.

import {
  TUTORIAL_STEPS,
  getTutorialStepDefinition,
  tutorialStepIndex,
} from "@lorahworld/common/Tutorial";
import type { AnnounceTutorialStatusEvent } from "@lorahworld/common/SocketEvents";

export interface ITutorialStatusView {
  /** "Tutorial · Step 2 of 5". */
  step_label: string;
  /** The step's title ("Up to the terrace"). */
  title: string;
  /** Its directions, a line each, for the way the player plays. */
  instructions: string[];
  /** For a step of knocking dummies down: "Training dummies: 1 / 3"; null otherwise. */
  progress_label: string | null;
  /** How far through the step's count the player is, 0..1; null when it has none. */
  progress_fraction: number | null;
  /** Whether this is the last step (the rift out). */
  last: boolean;
}

export function describeTutorialStatus(
  status: Pick<AnnounceTutorialStatusEvent, "step_id" | "defeated">,
  touch: boolean,
): ITutorialStatusView {
  const definition = getTutorialStepDefinition(status.step_id);
  const index: number = tutorialStepIndex(status.step_id);
  const goal = definition.goal;
  const count: number | null = goal.kind === "defeat" ? goal.count : null;
  const defeated: number = count === null ? 0 : Math.min(count, Math.max(0, status.defeated));
  return {
    step_label: `Tutorial · Step ${index + 1} of ${TUTORIAL_STEPS.length}`,
    title: definition.title,
    instructions: definition.instructions.map((line) => (touch ? line.touch : line.keyboard)),
    progress_label: count === null ? null : `Training dummies knocked down: ${defeated} / ${count}`,
    progress_fraction: count === null ? null : defeated / count,
    last: index === TUTORIAL_STEPS.length - 1,
  };
}
