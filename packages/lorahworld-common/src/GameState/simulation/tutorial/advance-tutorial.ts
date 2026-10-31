// advance-tutorial.ts
//
// The per-tick step of the tutorial world (a no-op anywhere else):
//
// 1. The training yard — stand a dummy on every empty post that is due
//    (`tutorial-dummies.ts`).
// 2. The rift out — raise it on the exit tile once its chunk is streamed
//    (`tutorial-rift.ts`).
// 3. The players — move each one on through the steps their doings have
//    finished (`tutorial-steps.ts`), and remind anyone who walks into the
//    rift before their training is done what is left to do (the rift only
//    takes a player on its last step; see `tutorial-rift-access.ts`).

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { LorahworldServerConfig } from "@/LorahworldServerConfig";
import type { TBlockEditLogEntry } from "@/Blocks/BlockEditLogEntry";
import type { TInventoryLogEntry } from "@/Inventory/InventoryLogEntry";
import { secondsToTicks } from "@/Combat/combat-constants";
import { getTutorialLayout, type ITutorialLayout } from "@/Tutorial/tutorial-layout";
import { getTutorialStepDefinition } from "@/Tutorial/steps/registry";
import isPlayerAlive from "../../isPlayerAlive";
import { portalDestinationTouchedBy } from "../detect-portal-contacts";
import { getPlayerGameModeDefinition } from "../apply-admin-set-game-mode";
import type { TTutorialLogEntry } from "./tutorial-log";
import { tendTutorialDummies } from "./tutorial-dummies";
import { raiseTutorialRiftIfDue } from "./tutorial-rift";
import { mayLeaveThroughTutorialRift } from "./tutorial-rift-access";
import { advancePlayerTutorial } from "./tutorial-steps";

/** How often a player standing in the rift too soon is reminded. */
export const TUTORIAL_RIFT_REMINDER_SECONDS = 8 as const satisfies number;

export interface IAdvanceTutorialOpts {
  /** Mutated in place. */
  state: ILorahworldServerGameState;
  config: LorahworldServerConfig;
  log: (entry: TTutorialLogEntry) => void;
  logInventory: (entry: TInventoryLogEntry) => void;
  logBlockEdit: (entry: TBlockEditLogEntry) => void;
}

/** The layout of the tutorial a game state is in, or null outside it. */
export function tutorialLayoutForState(
  state: Pick<ILorahworldServerGameState, "tutorial">,
): ITutorialLayout | null {
  return state.tutorial ? getTutorialLayout() : null;
}

/** What a player who walked into the rift too soon is told. */
export function describeTutorialRiftReminder(step_title: string): string {
  return `The rift will not take you yet — finish your training first: ${step_title}.`;
}

function remindEarlyRiftWalkers(opts: IAdvanceTutorialOpts): void {
  const { state, config } = opts;
  const tutorial = state.tutorial;
  if (!tutorial) {
    return;
  }
  const every: number = secondsToTicks(TUTORIAL_RIFT_REMINDER_SECONDS, config.tickrate);
  for (const uid of state.users) {
    const progress = tutorial.progress[uid];
    if (
      !progress ||
      !isPlayerAlive(state, uid) ||
      // A spectator flies through the rift like through everything else
      !getPlayerGameModeDefinition(state, uid).interacts ||
      mayLeaveThroughTutorialRift(state, uid) ||
      !portalDestinationTouchedBy(state, uid)
    ) {
      continue;
    }
    const last: number | undefined = tutorial.rift_reminded_at_ticks[uid];
    if (last !== undefined && state.server_tick - last < every) {
      continue;
    }
    tutorial.rift_reminded_at_ticks[uid] = state.server_tick;
    opts.log({
      kind: "tutorialMessage",
      uid,
      message: describeTutorialRiftReminder(getTutorialStepDefinition(progress.step_id).title),
    });
  }
}

export function advanceTutorial(opts: IAdvanceTutorialOpts): void {
  const { state, config } = opts;
  const tutorial = state.tutorial;
  const layout: ITutorialLayout | null = tutorialLayoutForState(state);
  if (!tutorial || !layout) {
    return;
  }
  tendTutorialDummies({
    state,
    tutorial,
    layout,
    chunk_size: config.chunk_size,
    tickrate: config.tickrate,
  });
  raiseTutorialRiftIfDue({
    state,
    layout,
    chunk_size: config.chunk_size,
    logBlockEdit: opts.logBlockEdit,
  });
  for (const uid of state.users) {
    advancePlayerTutorial(
      { state, layout, log: opts.log, logInventory: opts.logInventory },
      uid,
    );
  }
  remindEarlyRiftWalkers(opts);
}

export default advanceTutorial;
