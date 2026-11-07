// tutorial-steps.ts
//
// Moving a player through the tutorial's steps (see `@/Tutorial/steps`).
// Each tick a player is checked against their step's goal: standing in its
// area for a `reach` step — or in the area of a later `reach` step with
// nothing else between (a resumed player already further along) —, enough
// dummies knocked down for a `defeat` step. A `talk` step is finished by
// the NPC they talk to, through a reply's `finish_tutorial_step`
// (`finishTutorialStepThrough`, which also finishes the talk and reach
// steps before it a player walked past). A finished step hands out its
// grants (topped up: only what the player does not already carry), says
// its completion line in their chat and moves them on to the next; the
// last step, the rift, is finished by the server taking them out of the
// tutorial.

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import type { TCombatEntityRef } from "@/Combat/CombatEntityRef";
import type { ServerMobState } from "@/Combat/ServerMobState";
import type { ITutorialLayout } from "@/Tutorial/tutorial-layout";
import { tutorialAreaAt } from "@/Tutorial/tutorial-layout";
import type {
  ITutorialGrantedItem,
  ITutorialStepDefinition,
  TutorialStepId,
} from "@/Tutorial/steps/TutorialStep";
import {
  TUTORIAL_STEPS,
  getTutorialStepDefinition,
  nextTutorialStepId,
  tutorialStepIndex,
} from "@/Tutorial/steps/registry";
import type { TutorialProgress } from "@/Tutorial/TutorialProgress";
import isPlayerAlive from "../../isPlayerAlive";
import { getPlayerGameModeDefinition } from "../apply-admin-set-game-mode";
import type { TTutorialLogEntry } from "./tutorial-log";
import { topUpPlayerItems } from "../top-up-items";

export interface ITutorialStepsOpts {
  /** Mutated in place. */
  state: ILorahworldServerGameState;
  layout: ITutorialLayout;
  log: (entry: TTutorialLogEntry) => void;
  logInventory: (entry: TInventoryLogEntry) => void;
}

/**
 * Hand a player a step's items, topping up: of each, only as many as they
 * do not already carry (a player who left and came back is not handed a
 * second kit). Returns whether anything was given.
 */
export function grantTutorialItems(
  state: ILorahworldServerGameState,
  uid: string,
  grants: readonly ITutorialGrantedItem[],
  now: number = Date.now(),
): boolean {
  return topUpPlayerItems(state, uid, grants, now);
}

/**
 * The index of the last step a player standing in `area` has finished by
 * being there: the furthest `reach` step for that area in the unbroken
 * run of `reach` steps from their current one. -1 when it finishes none.
 */
function furthestReachedStepIndex(current_index: number, area: string | null): number {
  let reached = -1;
  for (let index = current_index; index < TUTORIAL_STEPS.length; index++) {
    const goal = TUTORIAL_STEPS[index]!.goal;
    if (goal.kind !== "reach") {
      break;
    }
    if (goal.area === area) {
      reached = index;
    }
  }
  return reached;
}

/** Whether a player's current step is done by what they have done so far. */
function isStepDone(
  definition: ITutorialStepDefinition,
  progress: TutorialProgress,
  reached_index: number,
): boolean {
  const goal = definition.goal;
  switch (goal.kind) {
    case "reach":
      return reached_index >= tutorialStepIndex(definition.step_id);
    case "defeat":
      return progress.defeated >= goal.count;
    // Finished by the NPC (finishTutorialStepThrough), and the rift by the server
    case "talk":
    case "rift":
      return false;
  }
}

/** Finish a player's current step: hand out its grants, move them on. */
function finishStep(
  opts: Pick<ITutorialStepsOpts, "state" | "log" | "logInventory">,
  uid: string,
  progress: TutorialProgress,
  definition: ITutorialStepDefinition,
): void {
  if (definition.grants && grantTutorialItems(opts.state, uid, definition.grants)) {
    opts.logInventory({ kind: "inventoryUpdated", uid });
  }
  if (definition.completion_message) {
    opts.log({ kind: "tutorialMessage", uid, message: definition.completion_message });
  }
  const next = nextTutorialStepId(definition.step_id);
  if (next) {
    progress.step_id = next;
    progress.defeated = 0;
  }
}

/**
 * Check one player against their step (and on through every step their
 * doings have already finished). Returns whether their place changed.
 */
export function advancePlayerTutorial(opts: ITutorialStepsOpts, uid: string): boolean {
  const { state, layout } = opts;
  const progress = state.tutorial?.progress[uid];
  const movement = state.player_positions[uid];
  // A spectator flying over the course has not walked it
  if (
    !progress ||
    !movement ||
    !isPlayerAlive(state, uid) ||
    !getPlayerGameModeDefinition(state, uid).interacts
  ) {
    return false;
  }
  const reached: number = furthestReachedStepIndex(
    tutorialStepIndex(progress.step_id),
    tutorialAreaAt(layout, Math.floor(movement.position[0]), Math.floor(movement.position[2])),
  );
  let changed = false;
  for (let guard = 0; guard < TUTORIAL_STEPS.length; guard++) {
    const definition = getTutorialStepDefinition(progress.step_id);
    if (!isStepDone(definition, progress, reached)) {
      break;
    }
    finishStep(opts, uid, progress, definition);
    changed = true;
  }
  if (changed) {
    opts.log({ kind: "tutorialProgress", uid });
  }
  return changed;
}

/**
 * Count a training dummy knocked down by a player towards their step, if
 * it is one of knocking down that kind of mob. Returns whether it counted
 * (the step itself is finished on the tutorial's next pass).
 */
export function creditTutorialDefeat(
  state: Pick<ILorahworldServerGameState, "tutorial">,
  mob: Pick<ServerMobState, "mob_type_id" | "tutorial_spawn_id">,
  source: TCombatEntityRef,
): boolean {
  const tutorial = state.tutorial;
  if (!tutorial || mob.tutorial_spawn_id === undefined || source.kind !== "player") {
    return false;
  }
  const progress = tutorial.progress[source.uid];
  if (!progress) {
    return false;
  }
  const goal = getTutorialStepDefinition(progress.step_id).goal;
  if (goal.kind !== "defeat" || goal.mob_type_id !== mob.mob_type_id) {
    return false;
  }
  progress.defeated += 1;
  return true;
}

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
