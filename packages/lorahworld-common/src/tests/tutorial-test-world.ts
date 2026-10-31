// tutorial-test-world.ts
//
// Builders for the tutorial tests: the tutorial world's game state with
// the vale streamed in and (optionally) one spawned player, the way a world
// worker would have them after a join.

import LorahworldServerGameStateBuilder from "@/GameState/game-state-builder";
import type { ILorahworldServerGameState } from "@/GameState/game-state-schema";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import { TUTORIAL_TERRAIN_GENERATOR_ID, TUTORIAL_WORLD_ID, TUTORIAL_WORLD_ROW_SETTINGS } from "@/Tutorial/tutorial-world";
import { dungeonTileCentre, type IDungeonTileArea } from "@/Dungeons/DungeonLayout";
import { getTutorialLayout } from "@/Tutorial/tutorial-layout";
import { joinRequestFor, streamChunksAround } from "./dungeon-test-world";
import MockServerConfig from "./MockServerConfig";
import logger from "./TestsLogger";

export const TUTORIAL_TEST_PLAYER = "22222222-2222-4222-8222-222222222222";
export const TUTORIAL_TEST_EXIT_WORLD = "lorahworld";

export interface ITutorialBuilderOpts {
  /** Whether the player joins (an empty tutorial posts no dummies). */
  join?: boolean;
  /** Extra fields for the join (persisted state, …). */
  join_request?: Partial<WorldJoinRequest>;
  /** How many chunks round the map's corner to stream in (default: all of it). */
  stream_radius?: number;
}

/** The tutorial world's builder, with a player in the glade and the vale streamed. */
export function tutorialBuilder(opts: ITutorialBuilderOpts = {}): LorahworldServerGameStateBuilder {
  const settings = TUTORIAL_WORLD_ROW_SETTINGS;
  const state = LorahworldServerGameStateBuilder.defaultGameState(TUTORIAL_WORLD_ID, {
    terrain_generator: TUTORIAL_TERRAIN_GENERATOR_ID,
    mob_spawning: settings.mob_spawning,
    mob_despawning: settings.mob_despawning,
    inventory_on_death: settings.inventory_on_death,
    dungeon_portals: settings.dungeon_portals,
    building: settings.building,
    atmosphere: settings.atmosphere,
    tutorial: { exit_world_id: TUTORIAL_TEST_EXIT_WORLD },
  });
  streamChunksAround(state, TUTORIAL_TERRAIN_GENERATOR_ID, [0, 0], opts.stream_radius ?? 5);
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state,
    config: MockServerConfig,
    logger,
  });
  if (opts.join ?? true) {
    builder.joinGame(joinRequestFor(TUTORIAL_TEST_PLAYER, opts.join_request ?? {}));
    builder.spawnPlayerImmediate(TUTORIAL_TEST_PLAYER);
  }
  return builder;
}

/** The centre of an area's first tile, on its ground (for teleporting a player there). */
export function tutorialAreaPosition(area: IDungeonTileArea): [number, number, number] {
  const [x, , z] = dungeonTileCentre([area.col, area.row]);
  return [x, 0, z];
}

/** Put a player at a world position (their footing is whatever is there). */
export function placePlayer(
  state: ILorahworldServerGameState,
  uid: string,
  position: [number, number, number],
): void {
  state.player_positions[uid]!.position = position;
}

export { getTutorialLayout };
