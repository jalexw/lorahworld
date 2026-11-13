import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder, {
  createDefaultGameState,
  groundSamplerForGameState,
  isValidGameState,
  type ILorahworldServerGameState,
  type TAdminPlayerCommandResult,
} from "@lorahworld/common/GameState";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type {
  AnnounceBlockPlacedEvent,
  AnnounceMapEditedEvent,
  WorldJoinRequest,
} from "@lorahworld/common/SocketEvents";
import type { TGameTickInput } from "./TGameTickEvaluator";
import { DefaultCharacterAppearance } from "@lorahworld/common/player";
import { getWorldBlock, type TPersistedBlockEdit } from "@lorahworld/common/Blocks";
import ChunkCoordinates from "@lorahworld/common/ChunkCoordinates";
import { createTickTerrainMap } from "./broadcast-terrain-data";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: console.warn,
  error: console.error,
};

const EDITOR = "11111111-1111-4111-8111-111111111111";
const PLAYER = "22222222-2222-4222-8222-222222222222";

function joinRequestFor(uid: string, extra: Partial<WorldJoinRequest> = {}): WorldJoinRequest {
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

function tick(state: ILorahworldServerGameState, inputs: TGameTickInput[]) {
  const results: TAdminPlayerCommandResult[] = [];
  const mapEdits: AnnounceMapEditedEvent[] = [];
  const placed: AnnounceBlockPlacedEvent[] = [];
  const persisted: TPersistedBlockEdit[] = [];
  const result = gameTick({
    state,
    inputs,
    server_config,
    world_id: DEFAULT_WORLD_ID,
    world_time_epoch_ms: Date.now(),
    broadcaster: createNoOpGameTickStateBroadcaster({
      mapEdited: (event) => mapEdits.push(event),
      blockPlaced: (event) => placed.push(event),
    }),
    logger,
    hooks: {
      onAdminPlayerCommandResults: (batch) => results.push(...batch),
      onBlockEditsApplied: (edits) => persisted.push(...edits),
    },
  });
  return { state: result.state, results, mapEdits, placed, persisted };
}

/** A map editor and a survival player a step apart, with the ground round them generated. */
function world(): ILorahworldServerGameState {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: createDefaultGameState(DEFAULT_WORLD_ID),
    config: server_config,
    logger,
  });
  for (const [uid, z] of [[EDITOR, 0.5], [PLAYER, 2]] as const) {
    builder.joinGame(joinRequestFor(uid, uid === EDITOR ? { game_mode: "map-editor" } : {}));
    builder.spawnPlayerImmediate(uid);
    builder.exportState().player_positions[uid]!.position = [0.5, 30, z];
  }
  const state = builder.exportState();
  const terrain = createTickTerrainMap({ state, config: server_config, world_id: DEFAULT_WORLD_ID });
  for (let chunk_x = -4; chunk_x <= 4; chunk_x++) {
    for (let chunk_y = -4; chunk_y <= 4; chunk_y++) {
      terrain.loadChunkTerrains(new ChunkCoordinates({ chunk_x, chunk_y, chunk_size: server_config.chunk_size }));
    }
  }
  // Hovering a couple of blocks over the ground
  for (const uid of [EDITOR, PLAYER]) {
    const [x, , z] = state.player_positions[uid]!.position;
    state.player_positions[uid]!.position = [x, groundCell(state, Math.floor(x), Math.floor(z)) + 2, z];
  }
  return state;
}

/** The cell resting on the ground under a column. */
function groundCell(state: ILorahworldServerGameState, x: number, z: number): number {
  return Math.floor(groundSamplerForGameState(state, server_config.chunk_size)(x + 0.5, z + 0.5) + 1e-6);
}

describe("Game tick map editor", () => {
  test("a prefab set down is answered, broadcast as one map edit and handed to persistence", () => {
    const state = world();
    const anchor: [number, number, number] = [0, groundCell(state, 0, 12), 12];
    const after = tick(state, [
      { type: "placePrefab", request_id: "prefab-1", uid: EDITOR, prefab_id: "cottage", anchor, rotation: 0, seed: 1 },
    ]);
    expect(after.results).toEqual([
      expect.objectContaining({ request_id: "prefab-1", ok: true, type: "placePrefab", prefab_id: "cottage" }),
    ]);
    expect(after.mapEdits).toHaveLength(1);
    const [edit] = after.mapEdits;
    expect(edit!.by_uid).toBe(EDITOR);
    expect(edit!.placed.length).toBeGreaterThan(300);
    expect(after.persisted.filter((entry) => entry.kind === "mapEdited")).toHaveLength(1);
    expect(getWorldBlock(after.state.blocks, [anchor[0], anchor[1], anchor[2]])?.block_type).toBe("OAK_PLANKS");
    expect(isValidGameState(after.state)).toBeTrue();
  });

  test("a map editor places from the palette at its reach, and never strikes", () => {
    const state = world();
    const health: number = state.player_states[PLAYER]!.health;
    const cell: [number, number, number] = [15, groundCell(state, 15, 0) + 1, 0];
    const after = tick(state, [
      { type: "meleeAttack", uid: EDITOR, yaw: 0, timestamp: 1 },
      { type: "placeBlock", uid: EDITOR, position: cell, block_type: "OAK_PLANKS", inventory_slot: 0, timestamp: 1 },
    ]);
    expect(after.placed.map((event) => event.block.position)).toEqual([cell]);
    expect(after.state.player_states[PLAYER]!.health).toBe(health);
  });

  test("a stroke of the terrain brush reshapes the ground and is broadcast with the tiles it changed", () => {
    const state = world();
    const before: number = groundSamplerForGameState(state, server_config.chunk_size)(6.5, 6.5);
    const after = tick(state, [
      { type: "editTerrain", request_id: "stroke-1", uid: EDITOR, tool: "raise", center: [6.5, 6.5], radius: 3 },
    ]);
    expect(after.results).toEqual([
      expect.objectContaining({ request_id: "stroke-1", ok: true, type: "editTerrain", tool: "raise" }),
    ]);
    const [edit] = after.mapEdits;
    expect(edit!.terrain.length).toBeGreaterThan(0);
    expect(edit!.terrain_chunks).toHaveLength(edit!.terrain.length);
    expect(groundSamplerForGameState(after.state, server_config.chunk_size)(6.5, 6.5)).toBeGreaterThan(before);
  });

  test("a survival player's map editor commands are refused", () => {
    const after = tick(world(), [
      { type: "editTerrain", request_id: "stroke-1", uid: PLAYER, tool: "raise", center: [6.5, 6.5], radius: 3 },
      { type: "placePrefab", request_id: "prefab-1", uid: PLAYER, prefab_id: "cottage", anchor: [0, 0, 12], rotation: 0, seed: 1 },
    ]);
    expect(after.results.map((result) => (result.ok ? "ok" : result.code))).toEqual(["not_map_editor", "not_map_editor"]);
    expect(after.mapEdits).toHaveLength(0);
  });
});
