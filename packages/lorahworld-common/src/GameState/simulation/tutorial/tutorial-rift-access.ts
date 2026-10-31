// tutorial-rift-access.ts
//
// Who the rift out of the tutorial takes: only a player whose training is
// done (their step is the last, `rift`). Kept apart from the rift's blocks
// so the portal contact scan can ask without pulling the dungeon steps in.

import type { ILorahworldServerGameState } from "../../game-state-schema";
import { getTutorialStepDefinition } from "@/Tutorial/steps/registry";

/**
 * Whether the portals of this world take this player: anywhere but the
 * tutorial every portal does; in it, only once their training is done.
 */
export function mayLeaveThroughTutorialRift(
  state: Pick<ILorahworldServerGameState, "tutorial">,
  uid: string,
): boolean {
  const tutorial = state.tutorial;
  if (!tutorial) {
    return true;
  }
  const progress = tutorial.progress[uid];
  return !!progress && getTutorialStepDefinition(progress.step_id).goal.kind === "rift";
}
