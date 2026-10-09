// BuildingSetting.test.ts
//
// A world's building setting: with it disabled nobody places, breaks,
// tills or sows — a break in progress is dropped — while ripe crops still
// harvest; switching it back lets them build again. Dungeon worlds start
// disabled — their walls are ordinary blocks anywhere building is allowed.

import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import giveInventoryItem from "@/tests/giveInventoryItem";
import mineBlock from "@/tests/mineBlock";
import { DefaultCharacterAppearance } from "@/player";
import { createWorldBlock, type BlockCellPosition } from "@/Blocks/Block";
import { getWorldBlock, setWorldBlock } from "@/Blocks/WorldBlockData";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import createDefaultGameState from "./createDefaultGameState";
import type { IGameStateBuilder } from "./IGameStateBuilder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import { isAdminWorldCommand, type ISetBuildingCommand } from "./admin-world-commands";
import { isBuildingEnabled } from "./simulation/apply-set-building";
import { dungeonBuilder } from "@/tests/dungeon-test-world";

const UID = "11111111-1111-4111-8111-111111111111";
const config = MockServerConfig;
const DIRT_SLOT = 0;
const HOE_SLOT = 2;
const SEED_SLOT = 3;
/** Empty in every test: mining from it is bare-handed. */
const BARE_HAND_SLOT = 5;

const setBuilding = (building: ISetBuildingCommand["building"]): ISetBuildingCommand => ({
  type: "setBuilding",
  building,
});

/** A player on a grassy chunk with dirt, a hoe and seeds. */
function builderOnGrass(): { builder: IGameStateBuilder; state: ILorahworldServerGameState } {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
    logger,
  });
  builder.joinGame({
    type: "join",
    uid: UID,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: UID,
      name: "Builder",
      appearance: DefaultCharacterAppearance,
    },
  });
  builder.spawnPlayerImmediate(UID);
  const state = builder.exportState();
  const id = crypto.randomUUID();
  state.terrain.terrains[id] = {
    type: "terrain",
    id,
    terrain_type: "GRASS",
    geometry_type: "flat",
    width: config.chunk_size,
    length: config.chunk_size,
    origin: [0, 0, 0],
  };
  state.terrain.chunks["(0,0)"] = [id];
  state.player_positions[UID]!.position = [0.5, 0, 0.5];
  giveInventoryItem(state, UID, "dirt_block", 64, DIRT_SLOT);
  giveInventoryItem(state, UID, "hoe", 1, HOE_SLOT);
  giveInventoryItem(state, UID, "wheat_seeds", 10, SEED_SLOT);
  return { builder, state };
}

const place = (position: BlockCellPosition) =>
  ({
    type: "placeBlock",
    uid: UID,
    position,
    block_type: "DIRT",
    inventory_slot: DIRT_SLOT,
    timestamp: Date.now(),
  }) as const;
const till = (position: BlockCellPosition) =>
  ({ type: "tillSoil", uid: UID, position, inventory_slot: HOE_SLOT, timestamp: Date.now() }) as const;
const plant = (position: BlockCellPosition) =>
  ({ type: "plantSeed", uid: UID, position, inventory_slot: SEED_SLOT, timestamp: Date.now() }) as const;

describe("the world building setting", () => {
  test("is a world admin command, on by default and off in a dungeon", () => {
    expect(isAdminWorldCommand(setBuilding("disabled"))).toBeTrue();
    expect(isBuildingEnabled(createDefaultGameState("example"))).toBeTrue();
    expect(isBuildingEnabled(createDefaultGameState("example", { building: "disabled" }))).toBeFalse();
    expect(isBuildingEnabled(dungeonBuilder({ join: false }).exportState())).toBeFalse();
    // A dungeon world whose row allows building builds
    expect(
      isBuildingEnabled(dungeonBuilder({ join: false, building: "enabled" }).exportState()),
    ).toBeTrue();
  });

  test("disabled, nobody places, breaks, tills or sows; enabled again, they do", () => {
    const { builder, state } = builderOnGrass();
    setWorldBlock(state.blocks, createWorldBlock("STONE_BRICKS", [3, 0, 0]), config.chunk_size);
    expect(builder.applySetBuilding(setBuilding("disabled"))).toEqual({
      previous: "enabled",
      building: "disabled",
    });

    builder.applyPlaceBlock(place([2, 0, 0]));
    mineBlock(builder, UID, [3, 0, 0], BARE_HAND_SLOT, 200);
    builder.applyTillSoil(till([1, 0, 1]));
    expect(getWorldBlock(state.blocks, [2, 0, 0])).toBeUndefined();
    expect(getWorldBlock(state.blocks, [3, 0, 0])?.block_type).toBe("STONE_BRICKS");
    expect(getWorldBlock(state.blocks, [1, 0, 1])).toBeUndefined();
    expect(state.block_breaking[UID]).toBeUndefined();
    expect(state.player_inventories[UID]!.slots[DIRT_SLOT]!.quantity).toBe(64);

    builder.applySetBuilding(setBuilding("enabled"));
    builder.applyPlaceBlock(place([2, 0, 0]));
    mineBlock(builder, UID, [3, 0, 0], BARE_HAND_SLOT, 2000);
    builder.applyTillSoil(till([1, 0, 1]));
    expect(getWorldBlock(state.blocks, [2, 0, 0])?.block_type).toBe("DIRT");
    expect(getWorldBlock(state.blocks, [3, 0, 0])).toBeUndefined();
    expect(getWorldBlock(state.blocks, [1, 0, 1])?.block_type).toBe("TILLED_SOIL");

    // Soil tilled while it was allowed takes no seed once it is not
    builder.applySetBuilding(setBuilding("disabled"));
    builder.applyPlantSeed(plant([1, 0, 1]));
    expect(getWorldBlock(state.blocks, [1, 0, 1])?.block_type).toBe("TILLED_SOIL");
    expect(state.player_inventories[UID]!.slots[SEED_SLOT]!.quantity).toBe(10);
  });

  test("switching it off drops a break in progress", () => {
    const { builder, state } = builderOnGrass();
    setWorldBlock(state.blocks, createWorldBlock("STONE_BRICKS", [3, 0, 0]), config.chunk_size);
    builder.applyStartBreakingBlock({
      type: "startBreakingBlock",
      uid: UID,
      position: [3, 0, 0],
      inventory_slot: BARE_HAND_SLOT,
      timestamp: Date.now(),
    });
    expect(state.block_breaking[UID]).toBeDefined();
    builder.drainBlockEdits();
    builder.applySetBuilding(setBuilding("disabled"));
    builder.advanceBlockBreaking();
    expect(state.block_breaking[UID]).toBeUndefined();
    expect(builder.drainBlockEdits()).toEqual([
      { kind: "blockBreakingStopped", position: [3, 0, 0], by_uid: UID },
    ]);
    expect(getWorldBlock(state.blocks, [3, 0, 0])?.block_type).toBe("STONE_BRICKS");
  });

  test("a dungeon's wall, built where building is allowed, breaks and drops itself", () => {
    const { builder, state } = builderOnGrass();
    setWorldBlock(state.blocks, createWorldBlock("CASTLE_WALL", [3, 0, 0]), config.chunk_size);
    mineBlock(builder, UID, [3, 0, 0], BARE_HAND_SLOT, 2000);
    expect(getWorldBlock(state.blocks, [3, 0, 0])).toBeUndefined();
    expect(Object.values(state.dropped_items).map((dropped) => dropped.item.item_type_id)).toEqual([
      "demonstone",
    ]);
  });

  test("ripe crops still harvest with it off", () => {
    const { builder, state } = builderOnGrass();
    setWorldBlock(state.blocks, createWorldBlock("WHEAT", [2, 0, 0], { growth_stage: 4 }), config.chunk_size);
    builder.applySetBuilding(setBuilding("disabled"));
    builder.applyHarvestBlock({ type: "harvestBlock", uid: UID, position: [2, 0, 0], timestamp: Date.now() });
    expect(getWorldBlock(state.blocks, [2, 0, 0])?.growth_stage).toBe(0);
  });
});
