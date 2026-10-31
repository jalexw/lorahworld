// tutorial-rift.ts
//
// The rift out of the tutorial: the dungeons' rift arch, standing on the
// layout's exit tile once its chunk is streamed and leading to the
// tutorial's `exit_world_id` (the server's default world). Like every
// rift it is the world's own ephemeral edit, never persisted, raised again
// whenever the tutorial world boots. It only takes a player who has
// finished their training (whose step is the last, `rift`); anyone else
// walking into it is reminded what is left to do, now and then.

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { TBlockEditLogEntry } from "@/Blocks/BlockEditLogEntry";
import type { IDungeonLayout } from "@/Dungeons/DungeonLayout";
import { dungeonExitGatePlan } from "../dungeon/advance-dungeon";
import { isDungeonGateOpen, placeDungeonGate } from "../dungeon/dungeon-gate-blocks";
import { isTutorialTileStreamed } from "./tutorial-dummies";

/** Raise the rift out once its tile is streamed (and again if it is gone). */
export function raiseTutorialRiftIfDue(opts: {
  state: ILorahworldServerGameState;
  layout: IDungeonLayout;
  chunk_size: number;
  logBlockEdit: (entry: TBlockEditLogEntry) => void;
}): boolean {
  const { state, layout, chunk_size } = opts;
  const tutorial = state.tutorial;
  if (!tutorial || !isTutorialTileStreamed(state, layout.exit, chunk_size)) {
    return false;
  }
  const plan = dungeonExitGatePlan(layout);
  if (isDungeonGateOpen(state, plan, tutorial.exit_world_id)) {
    return false;
  }
  return placeDungeonGate(state, chunk_size, plan, tutorial.exit_world_id, opts.logBlockEdit) > 0;
}
