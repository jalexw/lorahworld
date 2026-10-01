// test-fixtures.ts
//
// Payloads the world-session tests stream into the real stores: flat
// one-chunk terrain tiles and chunk payloads (DefaultChunkSize = 10, so
// chunk (cx, 0) spans x in [10·cx, 10·cx + 10)).

import type {
  OnLoadTerrainEvent,
  TerrainDefinition,
} from "@lorahworld/common/Terrain";
import type { WorldBlockDefinition } from "@lorahworld/common/Blocks";
import { DefaultChunkSize } from "@lorahworld/common/LorahworldServerConfig";
import type {
  AnnounceMobStateEvent,
  AnnounceWorldJoinedEvent,
} from "@lorahworld/common/SocketEvents";
import type { IWorldSessionPlayer } from "./begin-world-session";

/** The player this client controls in the tests. */
export const LOCAL_PLAYER: IWorldSessionPlayer = {
  uid: crypto.randomUUID(),
  character_id: crypto.randomUUID(),
};

/** The server's answer to a join, for the local player unless overridden. */
export function worldJoined(
  world: string,
  player: IWorldSessionPlayer = LOCAL_PLAYER,
): AnnounceWorldJoinedEvent {
  return { type: "worldJoined", ...player, world };
}

/** A flat tile covering exactly chunk (chunk_x, 0). */
export function chunkTile(
  chunk_x: number,
  terrain_type: TerrainDefinition["terrain_type"],
): TerrainDefinition {
  return {
    type: "terrain",
    geometry_type: "flat",
    id: crypto.randomUUID(),
    terrain_type,
    origin: [chunk_x * DefaultChunkSize, 0, 0],
    width: DefaultChunkSize,
    length: DefaultChunkSize,
  };
}

/** A chunk payload as the server streams it: tiles, blocks, chunk list. */
export function chunkPayload(
  tiles: readonly TerrainDefinition[],
  blocks: readonly WorldBlockDefinition[],
): OnLoadTerrainEvent {
  return {
    type: "onLoadTerrain",
    terrain: tiles,
    blocks,
    chunks: tiles.map(
      (tile): [number, number] => [
        Math.floor(tile.origin[0] / DefaultChunkSize),
        0,
      ],
    ),
  };
}

export function mobState(world: string): AnnounceMobStateEvent {
  return {
    type: "mobStateUpdated",
    world,
    mob_id: crypto.randomUUID(),
    mob_type_id: "slime",
    position: [5, 1, 5],
    velocity: [0, 0, 0],
    health: 10,
    max_health: 10,
    facing_yaw: 0,
    server_tick: 1,
    server_timestamp: 1,
  };
}
