// apply-stamina-training.ts
//
// The stamina tree's experience source: time spent sprinting. The movement
// step reports how long each player actually sprinted this tick (a step
// only counts as a sprint while stamina pays for it); the seconds are
// banked on the player's state and paid out as experience in whole
// `SPRINT_EXPERIENCE_GRANT_SECONDS` stretches, so a long run sends the
// player their progress every couple of seconds rather than every tick.

import {
  SPRINT_EXPERIENCE_GRANT_SECONDS,
  getSprintExperience,
} from "@/SkillTrees/skill-experience";
import { grantSkillExperience, type ISkillSimulationOpts } from "./apply-skill-actions";

/** Bank `seconds` of sprinting for a player and pay out any whole stretches. */
export function trainSprintStamina(
  opts: ISkillSimulationOpts,
  uid: string,
  seconds: number,
): void {
  const playerState = opts.state.player_states[uid];
  if (!playerState || !(seconds > 0)) {
    return;
  }
  const banked: number = (playerState.sprint_training_seconds ?? 0) + seconds;
  const stretches: number = Math.floor(banked / SPRINT_EXPERIENCE_GRANT_SECONDS);
  playerState.sprint_training_seconds =
    banked - stretches * SPRINT_EXPERIENCE_GRANT_SECONDS;
  if (stretches > 0) {
    grantSkillExperience(
      opts,
      uid,
      "stamina",
      getSprintExperience(stretches * SPRINT_EXPERIENCE_GRANT_SECONDS),
    );
  }
}
