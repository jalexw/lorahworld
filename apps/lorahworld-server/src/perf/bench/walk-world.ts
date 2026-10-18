// walk-world.ts
//
// The walk benchmark's world: a fresh game state for the world id, the
// chunks around spawn generated up front (a long-lived world someone has
// explored), and players joined and spawned through real ticks.

import ChunkCoordinates from "@lorahworld/common/ChunkCoordinates";
import {
  createDefaultGameState,
  type ILorahworldServerGameState,
} from "@lorahworld/common/GameState";
import type { WorldJoinRequest } from "@lorahworld/common/JoinGameRequest";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import { createTickTerrainMap } from "@/game-loop/broadcast-terrain-data";

export const BENCH_TERRAIN_GENERATOR = "biome_v2" as const;

export function createBenchState(world_id: string): ILorahworldServerGameState {
  return structuredClone(createDefaultGameState(world_id, { mob_spawning: "standard" }));
}

/** Generate every chunk within `radius` of the origin into the state; returns how long it took. */
export function preExploreWorld(
  state: ILorahworldServerGameState,
  config: LorahworldServerConfig,
  radius: number,
): number {
  const started: number = performance.now();
  const terrainMap = createTickTerrainMap({
    state,
    config,
    world_id: state.world,
    terrain_generator: BENCH_TERRAIN_GENERATOR,
  });
  for (let x = -radius; x <= radius; x++) {
    for (let y = -radius; y <= radius; y++) {
      terrainMap.loadChunkTerrains(
        new ChunkCoordinates({ chunk_x: x, chunk_y: y, chunk_size: config.chunk_size }),
      );
    }
  }
  return performance.now() - started;
}

export function benchJoinRequest(index: number): WorldJoinRequest {
  const uid: string = crypto.randomUUID();
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `bench-${index}-${uid.slice(0, 6)}`,
      appearance: DefaultCharacterAppearance,
    },
  };
}
