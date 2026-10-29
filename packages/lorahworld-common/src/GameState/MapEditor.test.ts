// MapEditor.test.ts
//
// The map editor game mode in the simulation: block edits from the
// palette (nothing carried, nothing dropped, the map editor's reach,
// whatever the world's building setting), prefabs set down whole, and
// strokes of the terrain brush — each prefab and stroke one `mapEdited`
// entry — and the refusals of each.

import { describe, expect, it } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import { DefaultCharacterAppearance } from "@/player";
import { createWorldBlock, type BlockCellPosition } from "@/Blocks/Block";
import type { TBlockEditLogEntry, TMapEditedLogEntry } from "@/Blocks/BlockEditLogEntry";
import { getWorldBlock, setWorldBlock } from "@/Blocks/WorldBlockData";
import { createHeightfieldTerrain, type TerrainDefinition } from "@/Terrain";
import type { GameModeId } from "@/GameModes";
import { getPrefabDefinition } from "@/Prefabs";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import type { IEditTerrainCommand, IPlacePrefabCommand } from "./admin-player-commands";
import { groundSamplerForGameState } from "./ground-sampler";
import { isValidGameState } from "./is-valid-game-state";

const EDITOR = "11111111-1111-4111-8111-111111111111";
const PLAYER = "22222222-2222-4222-8222-222222222222";
const config = MockServerConfig;
const SIZE = config.chunk_size;
/** The patch of smooth ground laid: chunks -PATCH .. PATCH - 1 each way. */
const PATCH = 4;

function join(builder: LorahworldServerGameStateBuilder, uid: string, game_mode?: GameModeId): void {
  builder.joinGame({
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `p${uid.slice(0, 6)}`,
      appearance: DefaultCharacterAppearance,
    },
    ...(game_mode ? { game_mode } : {}),
  });
  builder.spawnPlayerImmediate(uid);
  builder.exportState().player_positions[uid]!.position = [0.5, 4, 0.5];
}

/** Level smooth ground at height 0 over the patch, or flat tiles with `flat`. */
function layGround(state: ILorahworldServerGameState, flat: boolean = false): void {
  state.terrain = { terrains: {}, chunks: {} };
  for (let chunk_x = -PATCH; chunk_x < PATCH; chunk_x++) {
    for (let chunk_y = -PATCH; chunk_y < PATCH; chunk_y++) {
      const tile: TerrainDefinition = flat
        ? {
            type: "terrain",
            terrain_type: "GRASS",
            id: crypto.randomUUID(),
            width: SIZE,
            length: SIZE,
            origin: [chunk_x * SIZE, 0, chunk_y * SIZE],
            geometry_type: "flat",
          }
        : createHeightfieldTerrain({
            id: crypto.randomUUID(),
            terrain_type: "GRASS",
            origin_x: chunk_x * SIZE,
            origin_z: chunk_y * SIZE,
            width: SIZE,
            length: SIZE,
            heightAt: () => 0,
          });
      state.terrain.terrains[tile.id] = tile;
      state.terrain.chunks[`(${chunk_x},${chunk_y})`] = [tile.id];
    }
  }
}

function world(opts: { flat?: boolean; building?: "enabled" | "disabled" } = {}) {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
    logger,
  }) as LorahworldServerGameStateBuilder;
  join(builder, EDITOR, "map-editor");
  join(builder, PLAYER);
  const state = builder.exportState();
  layGround(state, opts.flat);
  state.building = opts.building ?? "enabled";
  return { builder, state };
}

function place(builder: LorahworldServerGameStateBuilder, uid: string, position: BlockCellPosition, block_type = "STONE_BRICKS" as const): void {
  builder.applyPlaceBlock({ type: "placeBlock", uid, position, block_type, inventory_slot: 0, timestamp: 0 });
}

function breakAt(builder: LorahworldServerGameStateBuilder, uid: string, position: BlockCellPosition): void {
  builder.applyStartBreakingBlock({ type: "startBreakingBlock", uid, position, inventory_slot: 0, timestamp: 0 });
}

const prefab = (extra: Partial<IPlacePrefabCommand> = {}): IPlacePrefabCommand => ({
  type: "placePrefab",
  request_id: "prefab",
  uid: EDITOR,
  prefab_id: "cottage",
  anchor: [0, 0, 6],
  rotation: 0,
  seed: 7,
  ...extra,
});

const stroke = (extra: Partial<IEditTerrainCommand> = {}): IEditTerrainCommand => ({
  type: "editTerrain",
  request_id: "stroke",
  uid: EDITOR,
  tool: "raise",
  center: [5.5, 5.5],
  radius: 3,
  ...extra,
});

function mapEdits(entries: readonly TBlockEditLogEntry[]): TMapEditedLogEntry[] {
  return entries.filter((entry): entry is TMapEditedLogEntry => entry.kind === "mapEdited");
}

describe("a map editor's block edits", () => {
  it("place any block of the palette without carrying it, at the map editor's reach", () => {
    const { builder, state } = world();
    expect(state.player_inventories[EDITOR]!.slots.every((slot) => slot === null)).toBeTrue();
    place(builder, EDITOR, [20, 0, 0]);
    expect(getWorldBlock(state.blocks, [20, 0, 0])?.block_type).toBe("STONE_BRICKS");
    // A survival player with empty pockets places nothing, near or far
    place(builder, PLAYER, [1, 0, 2]);
    expect(getWorldBlock(state.blocks, [1, 0, 2])).toBeUndefined();
    // Beyond even the map editor's reach, and the world's own rift blocks
    place(builder, EDITOR, [40, 0, 0]);
    expect(getWorldBlock(state.blocks, [40, 0, 0])).toBeUndefined();
    place(builder, EDITOR, [2, 0, 2], "DUNGEON_GATE" as never);
    expect(getWorldBlock(state.blocks, [2, 0, 2])).toBeUndefined();
    expect(builder.drainBlockEdits().map((entry) => entry.kind)).toEqual(["blockPlaced"]);
  });

  it("break any block at a touch, dropping nothing, even where building is disabled", () => {
    const { builder, state } = world({ building: "disabled" });
    setWorldBlock(state.blocks, createWorldBlock("WOOD_LOG", [3, 0, 3]), SIZE);
    setWorldBlock(state.blocks, createWorldBlock("DUNGEON_GATE", [4, 0, 3]), SIZE);
    breakAt(builder, EDITOR, [3, 0, 3]);
    breakAt(builder, EDITOR, [4, 0, 3]);
    expect(getWorldBlock(state.blocks, [3, 0, 3])).toBeUndefined();
    expect(getWorldBlock(state.blocks, [4, 0, 3])?.block_type).toBe("DUNGEON_GATE");
    expect(state.block_breaking[EDITOR]).toBeUndefined();
    expect(Object.keys(state.dropped_items)).toHaveLength(0);
    place(builder, EDITOR, [3, 0, 3]);
    expect(getWorldBlock(state.blocks, [3, 0, 3])).toBeDefined();
    // ...where a survival player still may not
    breakAt(builder, PLAYER, [3, 0, 3]);
    expect(state.block_breaking[PLAYER]).toBeUndefined();
    expect(getWorldBlock(state.blocks, [3, 0, 3])).toBeDefined();
  });

  it("are the only world interactions a map editor makes", () => {
    const { builder } = world();
    expect(builder.canPlayerMakeInput(EDITOR, "placeBlock")).toBeTrue();
    expect(builder.canPlayerMakeInput(EDITOR, "startBreakingBlock")).toBeTrue();
    expect(builder.canPlayerMakeInput(EDITOR, "meleeAttack")).toBeFalse();
    expect(builder.canPlayerMakeInput(EDITOR, "chestTransfer")).toBeFalse();
    expect(builder.canPlayerMakeInput(PLAYER, "meleeAttack")).toBeTrue();
  });
});

describe("setting a prefab down", () => {
  it("clears what stood in its bounds and lays its blocks, as one map edit", () => {
    const { builder, state } = world();
    setWorldBlock(state.blocks, createWorldBlock("TALL_GRASS", [1, 0, 6]), SIZE);
    setWorldBlock(state.blocks, createWorldBlock("DUNGEON_GATE", [2, 2, 6]), SIZE);
    setWorldBlock(state.blocks, createWorldBlock("STONE", [9, 0, 6]), SIZE); // outside it
    builder.applyPlacePrefab(prefab());
    const [result] = builder.drainAdminPlayerCommandResults();
    const expected = getPrefabDefinition("cottage").place({ anchor: [0, 0, 6], rotation: 0, seed: 7 });
    expect(result).toMatchObject({ ok: true, type: "placePrefab", prefab_id: "cottage", bounds: expected.bounds });
    const [edit] = mapEdits(builder.drainBlockEdits());
    expect(edit!.by_uid).toBe(EDITOR);
    expect(getWorldBlock(state.blocks, [1, 0, 6])?.block_type).toBe("OAK_PLANKS");
    expect(getWorldBlock(state.blocks, [2, 2, 6])?.block_type).toBe("DUNGEON_GATE");
    expect(getWorldBlock(state.blocks, [9, 0, 6])?.block_type).toBe("STONE");
    // Every block of the cottage stands, but over the rift stone
    const laid = expected.blocks.filter((block) => block.position.join() !== "2,2,6");
    for (const block of laid) {
      expect(getWorldBlock(state.blocks, block.position)?.block_type).toBe(block.block_type);
    }
    expect(edit!.placed).toHaveLength(laid.length);
    expect(isValidGameState(state)).toBeTrue();
  });

  it("is refused out of reach, over ungenerated ground, or outside the map editor", () => {
    const { builder } = world();
    builder.applyPlacePrefab(prefab({ anchor: [0, 0, 36] }));
    builder.applyPlacePrefab(prefab({ anchor: [0, 0, 24], prefab_id: "abandoned_castle" }));
    builder.applyPlacePrefab(prefab({ uid: PLAYER }));
    expect(builder.drainAdminPlayerCommandResults().map((result) => (result.ok ? "ok" : result.code))).toEqual([
      "out_of_reach",
      "not_generated",
      "not_map_editor",
    ]);
    expect(builder.drainBlockEdits()).toHaveLength(0);
  });

  it("raises its foundation from the ground below it", () => {
    const { builder, state } = world();
    builder.applyPlacePrefab(prefab({ anchor: [0, 2, 6] }));
    expect(builder.drainAdminPlayerCommandResults()[0]?.ok).toBeTrue();
    expect(getWorldBlock(state.blocks, [0, 0, 6])?.block_type).toBe("COBBLESTONE");
    expect(getWorldBlock(state.blocks, [0, 1, 6])?.block_type).toBe("COBBLESTONE");
    expect(getWorldBlock(state.blocks, [0, 2, 6])?.block_type).toBe("OAK_PLANKS");
  });
});

describe("a stroke of the terrain brush", () => {
  it("reshapes the smooth ground, the world's collision and the ground cover with it", () => {
    const { builder, state } = world();
    setWorldBlock(state.blocks, createWorldBlock("TALL_GRASS", [5, 0, 5]), SIZE);
    const sample = () => groundSamplerForGameState(state, SIZE)(5.5, 5.5);
    expect(sample()).toBe(0);
    for (let i = 0; i < 3; i++) {
      builder.applyEditTerrain(stroke());
    }
    const results = builder.drainAdminPlayerCommandResults();
    expect(results.every((result) => result.ok && result.type === "editTerrain" && result.vertices > 0)).toBeTrue();
    expect(sample()).toBeGreaterThan(1.2);
    expect(getWorldBlock(state.blocks, [5, 0, 5])).toBeUndefined();
    expect(getWorldBlock(state.blocks, [5, 1, 5])?.block_type).toBe("TALL_GRASS");
    const edits = mapEdits(builder.drainBlockEdits());
    expect(edits).toHaveLength(3);
    expect(edits.every((edit) => edit.terrain.length > 0)).toBeTrue();
    expect(edits.some((edit) => edit.placed.some((block) => block.block_type === "TALL_GRASS"))).toBeTrue();
    expect(isValidGameState(state)).toBeTrue();
  });

  it("is refused on ground the brush cannot shape, or outside the map editor", () => {
    const flat = world({ flat: true });
    flat.builder.applyEditTerrain(stroke());
    const smooth = world();
    smooth.builder.applyEditTerrain(stroke({ uid: PLAYER }));
    smooth.builder.applyEditTerrain(stroke({ center: [60, 0] }));
    smooth.state.player_positions[EDITOR]!.position = [30, 4, 0.5];
    smooth.builder.applyEditTerrain(stroke({ center: [PATCH * SIZE - 1, 0] }));
    const codes = [...flat.builder.drainAdminPlayerCommandResults(), ...smooth.builder.drainAdminPlayerCommandResults()].map(
      (result) => (result.ok ? "ok" : result.code),
    );
    expect(codes).toEqual(["not_sculptable", "not_map_editor", "out_of_reach", "not_generated"]);
  });

  it("lets go of a break in progress on a cell it changed", () => {
    const { builder, state } = world();
    setWorldBlock(state.blocks, createWorldBlock("TALL_GRASS", [5, 0, 5]), SIZE);
    state.block_breaking[PLAYER] = { position: [5, 0, 5], inventory_slot: 0, progress_ticks: 3 };
    for (let i = 0; i < 3; i++) {
      builder.applyEditTerrain(stroke());
    }
    expect(state.block_breaking[PLAYER]).toBeUndefined();
    expect(builder.drainBlockEdits().some((entry) => entry.kind === "blockBreakingStopped")).toBeTrue();
  });
});
