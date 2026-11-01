// tutorial-players.ts
//
// A player's place in the tutorial across their join and leave: a joining
// player resumes the step they left on (their persisted progress) or, the
// first time, starts at the beginning; a leaving player's place goes with
// the snapshot of what they carried (see `player-persistence.ts`).

import type { ILorahworldServerGameState } from "../../game-state-schema";
import {
  createTutorialProgress,
  type TutorialProgress,
} from "@/Tutorial/TutorialProgress";

/** Give a joining player their place in the tutorial, if this is it. */
export function startPlayerTutorial(
  state: Pick<ILorahworldServerGameState, "tutorial">,
  uid: string,
  persisted: TutorialProgress | null | undefined,
): void {
  const tutorial = state.tutorial;
  if (!tutorial) {
    return;
  }
  tutorial.progress[uid] = persisted ? { ...persisted } : createTutorialProgress();
}

/** Forget a leaving player's place in the tutorial (once it is snapshotted). */
export function forgetPlayerTutorial(
  state: Pick<ILorahworldServerGameState, "tutorial">,
  uid: string,
): void {
  if (!state.tutorial) {
    return;
  }
  delete state.tutorial.progress[uid];
  delete state.tutorial.rift_reminded_at_ticks[uid];
}

/** A player's place in the tutorial, for the snapshot of what they carry. */
export function tutorialProgressOf(
  state: Pick<ILorahworldServerGameState, "tutorial">,
  uid: string,
): TutorialProgress | null {
  const progress = state.tutorial?.progress[uid];
  return progress ? { ...progress } : null;
}
