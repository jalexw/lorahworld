// dungeon-test-world.ts
//
// Builders for the dungeon tests: a game state for a dungeon world (or a
// flat overworld) with one spawned player and the chunks around them
// streamed in, the way a world worker would have them after a join.

import LorahworldServerGameStateBuilder from "@/GameState/game-state-builder";
import type { ILorahworldServerGameState } from "@/GameState/game-state-schema";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import { DefaultCharacterAppearance } from "@/player";
import TerrainMap from "@/Terrain/TerrainMap";
import ChunkCoordinates from "@/ChunkCoordinates";
import { resolveTerrainGenerator } from "@/Terrain/ChunkTerrainGenerator";
import type { IDefaultGameStateWorldSettings } from "@/GameState/createDefaultGameState";
import { getDungeonTypeDefinition } from "@/Dungeons/dungeons/registry";
import type { WorldDungeon } from "@/Dungeons/DungeonState";
import type { BuildingSetting, MobSpawningSetting } from "@/WorldDefinition";
import MockServerConfig from "./MockServerConfig";
import logger from "./TestsLogger";

export const DUNGEON_TEST_PLAYER = "11111111-1111-4111-8111-111111111111";
export const DUNGEON_TEST_WORLD_ID = "dungeon-testtesttest";
export const DUNGEON_TEST_RETURN_WORLD = "lorahworld";
export const DUNGEON_TEST_RETURN_POSITION: [number, number, number] = [10.5, 0, 20.5];

export function joinRequestFor(
  uid: string,
  extra: Partial<WorldJoinRequest> = {},
): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `p${uid.slice(0, 6)}`,
      appearance: DefaultCharacterAppearance,
    },
    ...extra,
  };
}

/** Stream in (generate) the chunks within `radius` chunks of a chunk. */
export function streamChunksAround(
  state: ILorahworldServerGameState,
  generator_id: string,
  centre: [chunk_x: number, chunk_y: number],
  radius: number,
): void {
  const map = new TerrainMap(state.world, state.terrain, MockServerConfig, {
    blocks: state.blocks,
    generator: resolveTerrainGenerator(generator_id),
  });
  for (let dx = -radius; dx <= radius; dx++) {
    for (let dy = -radius; dy <= radius; dy++) {
      map.loadChunkTerrains(
        new ChunkCoordinates({
          chunk_x: centre[0] + dx,
          chunk_y: centre[1] + dy,
          chunk_size: MockServerConfig.chunk_size,
        }),
      );
    }
  }
  state.terrain = map.data;
}

export interface IDungeonStateOpts {
  dungeon_type_id?: WorldDungeon["dungeon_type_id"];
  slain_spawn_ids?: number[];
  cleared?: boolean;
  mob_spawning?: MobSpawningSetting;
  /** The world row's building setting (default: none given, so a dungeon's disabled). */
  building?: BuildingSetting;
  /** Whether the player joins (an empty dungeon posts nobody). */
  join?: boolean;
  /** How many chunks around the map's corner to stream in (default: all of it). */
  stream_radius?: number;
}

/** A dungeon world's builder, with a player in its entry hall and the map streamed. */
export function dungeonBuilder(opts: IDungeonStateOpts = {}): LorahworldServerGameStateBuilder {
  const dungeon_type_id = opts.dungeon_type_id ?? "old_crypt";
  const definition = getDungeonTypeDefinition(dungeon_type_id);
  const settings: IDefaultGameStateWorldSettings = {
    terrain_generator: definition.terrain_generator_id,
    mob_spawning: opts.mob_spawning ?? "standard",
    mob_despawning: "never",
    atmosphere: "cavern",
    ...(opts.building ? { building: opts.building } : {}),
    dungeon: {
      dungeon_type_id,
      return_world_id: DUNGEON_TEST_RETURN_WORLD,
      return_position: DUNGEON_TEST_RETURN_POSITION,
      slain_spawn_ids: opts.slain_spawn_ids ?? [],
      cleared: opts.cleared ?? false,
    },
  };
  const state = LorahworldServerGameStateBuilder.defaultGameState(DUNGEON_TEST_WORLD_ID, settings);
  streamChunksAround(state, definition.terrain_generator_id, [0, 0], opts.stream_radius ?? 6);
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state,
    config: MockServerConfig,
    logger,
  });
  if (opts.join ?? true) {
    builder.joinGame(joinRequestFor(DUNGEON_TEST_PLAYER));
    builder.spawnPlayerImmediate(DUNGEON_TEST_PLAYER);
  }
  return builder;
}

/** A flat overworld's builder (rifts allowed), a player at the origin, the land around streamed. */
export function flatOverworldBuilder(
  settings: IDefaultGameStateWorldSettings = {},
): LorahworldServerGameStateBuilder {
  const state = LorahworldServerGameStateBuilder.defaultGameState("overworld", {
    terrain_generator: "test_flat_v1",
    mob_spawning: "no-mobs",
    dungeon_portals: "enabled",
    ...settings,
  });
  streamChunksAround(state, "test_flat_v1", [0, 0], 4);
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state,
    config: MockServerConfig,
    logger,
  });
  builder.joinGame(joinRequestFor(DUNGEON_TEST_PLAYER));
  builder.spawnPlayerImmediate(DUNGEON_TEST_PLAYER);
  builder.exportState().player_positions[DUNGEON_TEST_PLAYER]!.position = [0.5, 0, 0.5];
  return builder;
}
