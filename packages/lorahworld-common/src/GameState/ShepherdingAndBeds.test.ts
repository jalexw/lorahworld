import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import giveInventoryItem from "@/tests/giveInventoryItem";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import { isValidGameState } from "./is-valid-game-state";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { ShearMobRequest } from "@/SocketEvents/ShearMobRequest";
import type { SleepInBedRequest } from "@/SocketEvents/SleepInBedRequest";
import type { DyeItemRequest } from "@/SocketEvents/DyeItemRequest";
import { DefaultCharacterAppearance } from "@/player";
import { createWorldBlock, type BlockCellPosition } from "@/Blocks/Block";
import { removeWorldBlock, setWorldBlock } from "@/Blocks/WorldBlockData";
import { getMobTypeDefinition } from "@/Combat/MobType";
import { SHEEP_FLEECE } from "@/Combat/sheep-mob-type";
import { isMobShorn, SHEARING_REACH } from "@/Combat/mob-fleece";
import { secondsToTicks } from "@/Combat/combat-constants";
import { createSpawnedMob } from "./simulation/create-spawned-mob";
import { dropMobLoot } from "./simulation/apply-mob-loot";
import { getDyeDefinition } from "@/Dyes/dye-registry";
import { snapshotPlayerState, restoreJoinRecords } from "./player-persistence";
import { createPersistedCharacterStateSchema } from "@/player/persisted-character-state";
import { z } from "zod";

const UID = "22222222-2222-4222-8222-222222222222";
const config = MockServerConfig;

function joinRequestFor(uid: string): WorldJoinRequest {
  return {
    type: "join",
    uid,
    character: {
      character_id: crypto.randomUUID(),
      owner_uid: uid,
      name: `p${uid.slice(0, 6)}`,
      appearance: DefaultCharacterAppearance,
    },
  };
}

/** A spawned player standing at the origin, pockets empty. */
function playerInWorld(): { builder: LorahworldServerGameStateBuilder; state: () => ILorahworldServerGameState } {
  const builder = LorahworldServerGameStateBuilder.fromGameState({
    state: LorahworldServerGameStateBuilder.defaultGameState("example"),
    config,
    logger,
  });
  builder.joinGame(joinRequestFor(UID));
  builder.spawnPlayerImmediate(UID);
  builder.exportState().player_positions[UID]!.position = [0.5, 0, 0.5];
  builder.drainInventoryLog();
  builder.drainCombatLog();
  builder.drainSpawnPointLog();
  return { builder, state: () => builder.exportState() };
}

function addSheep(state: ILorahworldServerGameState, position: [number, number, number] = [2, 0, 0.5]): string {
  const mob = createSpawnedMob({
    definition: getMobTypeDefinition("sheep"),
    position,
    facing_yaw: 0,
    server_tick: state.server_tick,
    roll: () => 0,
  });
  state.mobs[mob.mob_id] = mob;
  return mob.mob_id;
}

const shear = (mob_id: string, inventory_slot: number = 0): ShearMobRequest => ({
  type: "shearMob",
  uid: UID,
  mob_id,
  inventory_slot,
  timestamp: Date.now(),
});

function droppedWool(state: ILorahworldServerGameState): number {
  return Object.values(state.dropped_items)
    .filter((dropped) => dropped.item.item_type_id === "wool")
    .reduce((total, dropped) => total + dropped.item.quantity, 0);
}

describe("shearing", () => {
  test("shears clip a sheep's fleece: wool pops out and the sheep is shorn until it grows back", () => {
    const { builder, state } = playerInWorld();
    giveInventoryItem(state(), UID, "shears");
    const sheep = addSheep(state());
    builder.applyShearMob(shear(sheep));
    const wool = droppedWool(state());
    expect(wool).toBeGreaterThanOrEqual(SHEEP_FLEECE.shear_quantity[0]);
    expect(wool).toBeLessThanOrEqual(SHEEP_FLEECE.shear_quantity[1]);
    const mob = state().mobs[sheep]!;
    expect(isMobShorn(mob, state().server_tick)).toBe(true);
    expect(mob.shorn_until_tick).toBe(
      state().server_tick + secondsToTicks(SHEEP_FLEECE.regrow_seconds, config.tickrate),
    );
    expect(isMobShorn(mob, mob.shorn_until_tick!)).toBe(false);
    expect(isValidGameState(state())).toBe(true);
  });

  test("a shorn sheep cannot be sheared again", () => {
    const { builder, state } = playerInWorld();
    giveInventoryItem(state(), UID, "shears");
    const sheep = addSheep(state());
    builder.applyShearMob(shear(sheep));
    const wool = droppedWool(state());
    builder.applyShearMob(shear(sheep));
    expect(droppedWool(state())).toBe(wool);
  });

  test("it takes shears, a woolly animal and arm's reach", () => {
    const { builder, state } = playerInWorld();
    giveInventoryItem(state(), UID, "tree_stick");
    const sheep = addSheep(state());
    builder.applyShearMob(shear(sheep));
    expect(droppedWool(state())).toBe(0);

    giveInventoryItem(state(), UID, "shears");
    const deer = createSpawnedMob({
      definition: getMobTypeDefinition("deer"),
      position: [1.5, 0, 0.5],
      facing_yaw: 0,
      server_tick: 0,
    });
    state().mobs[deer.mob_id] = deer;
    builder.applyShearMob(shear(deer.mob_id));
    expect(droppedWool(state())).toBe(0);

    const far = addSheep(state(), [0.5 + SHEARING_REACH + 1, 0, 0.5]);
    builder.applyShearMob(shear(far));
    expect(droppedWool(state())).toBe(0);
    expect(state().mobs[far]!.shorn_until_tick).toBeUndefined();
  });

  test("a sheep slain unshorn sheds some wool with its meat; a shorn one only its meat", () => {
    const { builder, state } = playerInWorld();
    const opts = {
      state: state(),
      config,
      logger,
      livingPlayers: [UID],
      log: () => {},
      roll: () => 0,
    };
    const woolly = state().mobs[addSheep(state())]!;
    dropMobLoot(opts, woolly);
    expect(droppedWool(state())).toBe(SHEEP_FLEECE.slain_quantity[0]);

    giveInventoryItem(state(), UID, "shears");
    const shornId = addSheep(state());
    builder.applyShearMob(shear(shornId));
    const before = droppedWool(state());
    dropMobLoot(opts, state().mobs[shornId]!);
    expect(droppedWool(state())).toBe(before);
    const meat = Object.values(state().dropped_items).filter((d) => d.item.item_type_id === "meat");
    expect(meat.length).toBe(2);
  });
});

const dye = (dye_slot: number, target: DyeItemRequest["target"]): DyeItemRequest => ({
  type: "dyeItem",
  uid: UID,
  dye_slot,
  target,
  timestamp: Date.now(),
});

describe("dyeing", () => {
  test("a dye colours a carried garment and is used up", () => {
    const { builder, state } = playerInWorld();
    giveInventoryItem(state(), UID, "blue_dye", 2, 1);
    giveInventoryItem(state(), UID, "knit_cap", 1, 2);
    builder.applyDyeItem(dye(1, { kind: "inventory", slot: 2 }));
    const slots = state().player_inventories[UID]!.slots;
    expect(slots[2]!.color).toBe(getDyeDefinition("blue").color);
    expect(slots[1]!.quantity).toBe(1);
    expect(builder.drainInventoryLog()).toContainEqual({ kind: "inventoryUpdated", uid: UID });
  });

  test("a dye colours a worn garment, and the world sees it", () => {
    const { builder, state } = playerInWorld();
    giveInventoryItem(state(), UID, "green_dye", 1, 3);
    builder.applyDyeItem(dye(3, { kind: "equipment", slot: "torso" }));
    expect(state().player_equipment[UID]!.torso!.color).toBe(getDyeDefinition("green").color);
    expect(state().player_inventories[UID]!.slots[3]).toBeNull();
    expect(builder.drainInventoryLog()).toContainEqual({ kind: "equipmentUpdated", uid: UID });
  });

  test("armour, printed pieces, non-garments and a garment already that colour keep the dye", () => {
    const { builder, state } = playerInWorld();
    giveInventoryItem(state(), UID, "red_dye", 1, 0);
    for (const item of ["iron_helmet", "polka_dot_skirt", "wool"] as const) {
      giveInventoryItem(state(), UID, item, 1, 1);
      builder.applyDyeItem(dye(0, { kind: "inventory", slot: 1 }));
      expect(state().player_inventories[UID]!.slots[0]!.quantity).toBe(1);
    }
    giveInventoryItem(state(), UID, "knit_cap", 1, 1);
    builder.applyDyeItem(dye(0, { kind: "inventory", slot: 1 }));
    expect(state().player_inventories[UID]!.slots[0]).toBeNull();
    giveInventoryItem(state(), UID, "red_dye", 1, 0);
    builder.applyDyeItem(dye(0, { kind: "inventory", slot: 1 }));
    expect(state().player_inventories[UID]!.slots[0]!.quantity).toBe(1);
    // A slot holding no dye dyes nothing
    builder.applyDyeItem(dye(1, { kind: "inventory", slot: 0 }));
    expect(state().player_inventories[UID]!.slots[0]!.color).toBeUndefined();
  });
});

const BED_CELL: BlockCellPosition = [2, 0, 0];

function placeBed(state: ILorahworldServerGameState, cell: BlockCellPosition = BED_CELL): void {
  setWorldBlock(state.blocks, { ...createWorldBlock("BED", cell), facing: "east" }, config.chunk_size);
}

const sleepInBed = (position: BlockCellPosition = BED_CELL): SleepInBedRequest => ({
  type: "sleepInBed",
  uid: UID,
  position,
  timestamp: Date.now(),
});

describe("beds", () => {
  test("using a bed makes it the player's spawn point here, and they are told", () => {
    const { builder, state } = playerInWorld();
    placeBed(state());
    builder.applySleepInBed(sleepInBed());
    expect(state().player_spawn_points?.[UID]).toEqual([{ world_id: "example", cell: BED_CELL }]);
    expect(builder.drainSpawnPointLog()).toEqual([
      { kind: "spawnPointUpdated", uid: UID, position: BED_CELL, reason: "set" },
    ]);
    expect(isValidGameState(state())).toBe(true);
  });

  test("a cell without a bed, or out of reach, sets nothing", () => {
    const { builder, state } = playerInWorld();
    builder.applySleepInBed(sleepInBed());
    const far: BlockCellPosition = [40, 0, 0];
    placeBed(state(), far);
    builder.applySleepInBed(sleepInBed(far));
    expect(state().player_spawn_points?.[UID]).toBeUndefined();
    expect(builder.drainSpawnPointLog()).toEqual([]);
  });

  test("a respawn wakes the player beside their bed — at its foot", () => {
    const { builder, state } = playerInWorld();
    placeBed(state());
    builder.applySleepInBed(sleepInBed());
    builder.schedulePlayerSpawn(UID, 0);
    // The bed faces east, so its foot is the cell east of it
    expect(state().player_spawn_locations[UID]).toEqual([3.5, 0, 0.5]);
  });

  test("a foot against a wall wakes them at the bed's side instead", () => {
    const { builder, state } = playerInWorld();
    placeBed(state());
    builder.applySleepInBed(sleepInBed());
    for (const y of [0, 1]) {
      setWorldBlock(state().blocks, createWorldBlock("STONE", [3, y, 0]), config.chunk_size);
    }
    builder.schedulePlayerSpawn(UID, 0);
    const [x, , z] = state().player_spawn_locations[UID]!;
    expect([x, z]).not.toEqual([3.5, 0.5]);
    expect(Math.abs(x - 2.5) + Math.abs(z - 0.5)).toBe(1);
  });

  test("a bed broken since is forgotten: the world's spawn, and the player is told why", () => {
    const { builder, state } = playerInWorld();
    placeBed(state());
    builder.applySleepInBed(sleepInBed());
    builder.drainSpawnPointLog();
    removeWorldBlock(state().blocks, BED_CELL, config.chunk_size);
    builder.schedulePlayerSpawn(UID, 0);
    expect(state().player_spawn_locations[UID]).not.toEqual([3.5, 0, 0.5]);
    expect(state().player_spawn_points?.[UID]).toBeUndefined();
    expect(builder.drainSpawnPointLog()).toEqual([
      { kind: "spawnPointUpdated", uid: UID, position: null, reason: "bed_missing" },
    ]);
  });

  test("spawn points persist with the character, every world's kept, and come back on join", () => {
    const { builder, state } = playerInWorld();
    state().player_spawn_points = {
      [UID]: [{ world_id: "elsewhere", cell: [9, 4, 9] }],
    };
    placeBed(state());
    builder.applySleepInBed(sleepInBed());
    const snapshot = snapshotPlayerState(state(), UID)!;
    expect(snapshot.state.spawn_points).toEqual([
      { world_id: "elsewhere", cell: [9, 4, 9] },
      { world_id: "example", cell: BED_CELL },
    ]);
    expect(createPersistedCharacterStateSchema(z).safeParse(snapshot.state).success).toBe(true);
    const restored = restoreJoinRecords(snapshot.state, "example", DefaultCharacterAppearance);
    expect(restored.spawn_points).toEqual(snapshot.state.spawn_points!);

    // Joining a world with one of their beds in it, they hear about it
    const again = LorahworldServerGameStateBuilder.fromGameState({
      state: LorahworldServerGameStateBuilder.defaultGameState("example"),
      config,
      logger,
    });
    again.joinGame({ ...joinRequestFor(UID), persisted_state: snapshot.state } as WorldJoinRequest);
    expect(again.drainSpawnPointLog()).toEqual([
      { kind: "spawnPointUpdated", uid: UID, position: BED_CELL, reason: "restored" },
    ]);
  });
});
