// tutorial-dummies.ts
//
// The training yard's dummies: one stands on each of the layout's posts
// once its chunk is in the streamed world, and one knocked down is stood
// back up on its post TUTORIAL_DUMMY_RESPAWN_SECONDS later — so however
// many new characters train at once, there is always a dummy to hit. They
// are posted whatever the world's mob spawning setting (they are the
// course, not the wildlife), and only while someone is in the world.

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { TutorialState } from "@/Tutorial/TutorialState";
import type { ITutorialDummyPost, ITutorialLayout } from "@/Tutorial/tutorial-layout";
import { tutorialCellFloorCentre } from "@/Tutorial/tutorial-layout";
import { blockCellChunkId, type BlockCellPosition } from "@/Blocks/Block";
import { getMobTypeDefinition } from "@/Combat/MobType";
import type { ServerMobState } from "@/Combat/ServerMobState";
import { secondsToTicks } from "@/Combat/combat-constants";
import { TUTORIAL_DUMMY_RESPAWN_SECONDS } from "@/Tutorial/tutorial-training-yard";
import { createSpawnedMob } from "../create-spawned-mob";

export { TUTORIAL_DUMMY_RESPAWN_SECONDS };

/** Whether a cell is in a streamed chunk. */
export function isTutorialCellStreamed(
  state: Pick<ILorahworldServerGameState, "terrain">,
  cell: BlockCellPosition,
  chunk_size: number,
): boolean {
  return !!state.terrain.chunks[blockCellChunkId(cell[0], cell[2], chunk_size)];
}

function postDummy(state: ILorahworldServerGameState, spawn: ITutorialDummyPost): void {
  const position = tutorialCellFloorCentre(spawn.cell);
  const mob: ServerMobState = {
    ...createSpawnedMob({
      definition: getMobTypeDefinition(spawn.mob_type_id),
      position,
      // Every dummy faces west, to the yard's gate players come in by
      // (forward is (sin(yaw), 0, cos(yaw)): -x)
      facing_yaw: -Math.PI / 2,
      server_tick: state.server_tick,
    }),
    home_position: position,
    tutorial_spawn_id: spawn.spawn_id,
  };
  state.mobs[mob.mob_id] = mob;
}

/**
 * Stand the dummies up: note the ones knocked down since last tick (their
 * posts stand empty for a moment), and post a dummy on every empty post
 * that is due and streamed. Returns how many were posted.
 */
export function tendTutorialDummies(opts: {
  state: ILorahworldServerGameState;
  tutorial: TutorialState;
  layout: ITutorialLayout;
  chunk_size: number;
  tickrate: number;
}): number {
  const { state, tutorial, layout } = opts;
  const standing = new Set<number>();
  for (const mob of Object.values(state.mobs)) {
    if (mob.tutorial_spawn_id !== undefined) {
      standing.add(mob.tutorial_spawn_id);
    }
  }
  const respawnTicks: number = secondsToTicks(TUTORIAL_DUMMY_RESPAWN_SECONDS, opts.tickrate);
  for (const spawn_id of tutorial.posted_spawn_ids) {
    if (!standing.has(spawn_id)) {
      tutorial.respawn_at_ticks[String(spawn_id)] = state.server_tick + respawnTicks;
    }
  }
  tutorial.posted_spawn_ids = tutorial.posted_spawn_ids.filter((spawn_id) => standing.has(spawn_id));
  if (state.users.length === 0) {
    return 0;
  }
  let posted = 0;
  for (const spawn of layout.dummies) {
    if (standing.has(spawn.spawn_id)) {
      continue;
    }
    const due: number | undefined = tutorial.respawn_at_ticks[String(spawn.spawn_id)];
    if (due !== undefined && state.server_tick < due) {
      continue;
    }
    if (!isTutorialCellStreamed(state, spawn.cell, opts.chunk_size)) {
      continue;
    }
    postDummy(state, spawn);
    delete tutorial.respawn_at_ticks[String(spawn.spawn_id)];
    tutorial.posted_spawn_ids.push(spawn.spawn_id);
    posted += 1;
  }
  return posted;
}
