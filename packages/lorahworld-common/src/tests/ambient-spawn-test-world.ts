// ambient-spawn-test-world.ts
//
// Builders for the tests of ground-bound ambient spawning (the turkeys of
// the autumn forests, each biome's own animal): a world with one spawned
// player at the origin, the spawn ring round them carpeted in one terrain
// type, and a run of spawn attempts that notes every mob that came out.

import LorahworldServerGameStateBuilder from "@/GameState/game-state-builder";
import type { ILorahworldServerGameState } from "@/GameState/game-state-schema";
import isValidGameState from "@/GameState/is-valid-game-state";
import type { TerrainDefinition, TerrainType } from "@/Terrain";
import type { MobTypeId } from "@/Combat/MobType";
import { MOB_SPAWN_MAX_RADIUS } from "@/Combat/combat-constants";
import MockServerConfig from "./MockServerConfig";
import logger from "./TestsLogger";
import { joinRequestFor } from "./dungeon-test-world";

/** How many spawn attempts `spawnMany` runs unless told otherwise. */
export const AMBIENT_SPAWN_TEST_ATTEMPTS = 120 as const satisfies number;

/** A mob noted by `spawnMany`: its type and the variant it came out in. */
export interface ISpawnedMobNote {
  mob_type_id: MobTypeId;
  variant_id?: string;
}

/** A builder with one spawned player at the origin. */
export function worldWithPlayerAtOrigin(): {
  builder: LorahworldServerGameStateBuilder;
  state: ILorahworldServerGameState;
} {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config: MockServerConfig,
    logger,
  }) as LorahworldServerGameStateBuilder;
  const uid: string = crypto.randomUUID();
  builder.joinGame(joinRequestFor(uid));
  builder.spawnPlayerImmediate(uid);
  builder.exportState().player_positions[uid]!.position = [0, 0, 0];
  return { builder, state: builder.exportState() };
}

/**
 * Carpet every chunk the spawn ring round the origin can reach with one
 * flat tile of `terrain_type`, indexed under its chunk.
 */
export function carpetSpawnRing(
  state: ILorahworldServerGameState,
  terrain_type: TerrainType,
): void {
  const size = MockServerConfig.chunk_size;
  const reach = Math.ceil(MOB_SPAWN_MAX_RADIUS / size) + 1;
  state.terrain = { terrains: {}, chunks: {} };
  for (let chunk_x = -reach; chunk_x < reach; chunk_x++) {
    for (let chunk_y = -reach; chunk_y < reach; chunk_y++) {
      const tile: TerrainDefinition = {
        type: "terrain",
        terrain_type,
        id: crypto.randomUUID(),
        width: size,
        length: size,
        origin: [chunk_x * size, 0, chunk_y * size],
        geometry_type: "flat",
      };
      state.terrain.terrains[tile.id] = tile;
      state.terrain.chunks[`(${chunk_x},${chunk_y})`] = [tile.id];
    }
  }
}

/**
 * Run spawn attempts, clearing each newcomer away after noting it so the
 * population caps never get in the way; returns every mob that spawned.
 * Throws if an attempt leaves the state invalid.
 */
export function spawnMany(
  builder: LorahworldServerGameStateBuilder,
  state: ILorahworldServerGameState,
  attempts: number = AMBIENT_SPAWN_TEST_ATTEMPTS,
): ISpawnedMobNote[] {
  const spawned: ISpawnedMobNote[] = [];
  builder.maybeSpawnMobs(); // schedules the first attempt
  for (let attempt = 0; attempt < attempts; attempt++) {
    state.server_tick = state.next_mob_spawn_tick!;
    builder.maybeSpawnMobs();
    if (!isValidGameState(state)) {
      throw new Error(`Spawn attempt ${attempt} left the game state invalid!`);
    }
    for (const [mob_id, mob] of Object.entries(state.mobs)) {
      spawned.push({ mob_type_id: mob.mob_type_id, variant_id: mob.variant_id });
      delete state.mobs[mob_id];
    }
  }
  return spawned;
}

/** The types among the noted mobs. */
export function typesOf(mobs: readonly { mob_type_id: MobTypeId }[]): Set<MobTypeId> {
  return new Set(mobs.map((mob) => mob.mob_type_id));
}
