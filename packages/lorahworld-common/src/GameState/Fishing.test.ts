import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import giveInventoryItem from "@/tests/giveInventoryItem";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import { isValidGameState } from "./is-valid-game-state";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { CastFishingLineRequest } from "@/SocketEvents/CastFishingLineRequest";
import type { ReelFishingLineRequest } from "@/SocketEvents/ReelFishingLineRequest";
import { DefaultCharacterAppearance } from "@/player";
import { createHeightfieldTerrain } from "@/Terrain/heightfield";
import { countItemsOfType } from "@/Inventory/inventory-slots";
import { getSkillTreeProgress } from "@/SkillTrees";
import {
  FISHING_LINE_MAX_LENGTH,
  FISH_BITE_WINDOW_SECONDS,
  getFishingCatchDefinition,
  listFishingCatches,
} from "@/Fishing";
import type { TFishingLogEntry } from "./simulation/fishing";

const UID = "33333333-3333-4333-8333-333333333333";
const config = MockServerConfig;
const CHUNK = config.chunk_size;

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

/**
 * An angler on a grassy bank at height 1 west of x = 0, over a lake whose
 * bed lies at `floor` east of it, a fishing rod in their first hotbar slot.
 */
function anglerByTheLake(floor = -4): LorahworldServerGameStateBuilder {
  const state = LorahworldServerGameStateBuilder.defaultGameState("example");
  for (let chunk_x = -3; chunk_x <= 3; chunk_x++) {
    for (let chunk_y = -3; chunk_y <= 3; chunk_y++) {
      const tile = createHeightfieldTerrain({
        id: crypto.randomUUID(),
        terrain_type: chunk_x < 0 ? "GRASS" : "SAND",
        origin_x: chunk_x * CHUNK,
        origin_z: chunk_y * CHUNK,
        width: CHUNK,
        length: CHUNK,
        heightAt: (x) => (x >= 0 ? floor : 1),
        water: { level: 0, frozen: false },
      });
      state.terrain.terrains[tile.id] = tile;
      state.terrain.chunks[`(${chunk_x},${chunk_y})`] = [tile.id];
    }
  }
  const builder = LorahworldServerGameStateBuilder.fromGameState({ state, config, logger });
  builder.joinGame(joinRequestFor(UID));
  builder.spawnPlayerImmediate(UID);
  const spawned = builder.exportState();
  spawned.player_positions[UID]!.position = [-2, 1, 0];
  spawned.daylight_cycle = 0.25;
  giveInventoryItem(spawned, UID, "fishing_rod", 1, 0);
  builder.drainInventoryLog();
  builder.drainCombatLog();
  return builder;
}

function cast(builder: LorahworldServerGameStateBuilder, target: [number, number, number], slot = 0): void {
  const request: CastFishingLineRequest = {
    type: "castFishingLine",
    uid: UID,
    inventory_slot: slot,
    target,
    timestamp: Date.now(),
  };
  builder.applyCastFishingLine(request);
}

function reel(builder: LorahworldServerGameStateBuilder): void {
  const request: ReelFishingLineRequest = { type: "reelFishingLine", uid: UID, timestamp: Date.now() };
  builder.applyReelFishingLine(request);
}

/** Run the fishing step a tick at a time until `until` holds (or give up). */
function waitFor(
  builder: LorahworldServerGameStateBuilder,
  until: (entries: readonly TFishingLogEntry[]) => boolean,
  max_ticks = 40 * 60,
): TFishingLogEntry[] {
  const seen: TFishingLogEntry[] = [];
  for (let i = 0; i < max_ticks; i++) {
    const state: ILorahworldServerGameState = builder.exportState();
    state.server_tick += 1;
    builder.advanceFishing();
    seen.push(...builder.drainFishingLog());
    if (until(seen)) {
      return seen;
    }
  }
  throw new Error("Timed out waiting on the line");
}

describe("fishing", () => {
  test("a cast lands on the water, a fish bites, and reeling it in lands the catch", () => {
    const builder = anglerByTheLake();
    cast(builder, [6, 0, 1]);
    const state = builder.exportState();
    const line = state.fishing_lines?.[UID];
    expect(line).toBeDefined();
    expect(line!.float_position).toEqual([6, 0, 1]);
    expect(line!.lands_tick).toBeGreaterThan(state.server_tick);
    expect(line!.bite_tick).toBeGreaterThan(line!.lands_tick);
    expect(isValidGameState(state)).toBe(true);
    const [casted] = builder.drainFishingLog();
    expect(casted).toMatchObject({ uid: UID, reason: "cast", line: { float_position: [6, 0, 1], biting: false } });

    const bite = waitFor(builder, (entries) => entries.some((entry) => entry.reason === "bite"));
    expect(bite.at(-1)!.line?.biting).toBe(true);

    reel(builder);
    const [caught] = builder.drainFishingLog();
    expect(caught?.reason).toBe("caught");
    expect(caught?.line).toBeNull();
    const landed = getFishingCatchDefinition(caught!.catch!.catch_id);
    expect(countItemsOfType(state.player_inventories[UID]!.slots, landed.item_type_id)).toBe(caught!.catch!.quantity);
    expect(builder.drainInventoryLog()).toContainEqual({ kind: "inventoryUpdated", uid: UID });
    expect(getSkillTreeProgress(state.player_skills[UID] ?? {}, "fishing").experience).toBe(landed.experience);
    expect(builder.drainCombatLog()).toContainEqual({ kind: "skillsUpdated", uid: UID });
    expect(state.fishing_lines).toBeUndefined();
  });

  test("reeled in before a bite, the line comes back empty", () => {
    const builder = anglerByTheLake();
    cast(builder, [6, 0, 1]);
    builder.drainFishingLog();
    reel(builder);
    expect(builder.drainFishingLog()).toEqual([{ uid: UID, reason: "reeled", line: null }]);
    expect(countItemsOfType(builder.exportState().player_inventories[UID]!.slots, "fishing_rod")).toBe(1);
    expect(builder.exportState().player_inventories[UID]!.slots.filter((slot) => slot !== null)).toHaveLength(1);
  });

  test("a bite left too long gets away, and another fish bites later", () => {
    const builder = anglerByTheLake();
    cast(builder, [6, 0, 1]);
    builder.drainFishingLog();
    waitFor(builder, (entries) => entries.some((entry) => entry.reason === "bite"));
    const window_ticks = Math.ceil(FISH_BITE_WINDOW_SECONDS * config.tickrate);
    const escaped = waitFor(builder, (entries) => entries.some((entry) => entry.reason === "escaped"), window_ticks + 2);
    expect(escaped.at(-1)!.line?.biting).toBe(false);
    waitFor(builder, (entries) => entries.some((entry) => entry.reason === "bite"));
    // ...and that one can be landed
    reel(builder);
    expect(builder.drainFishingLog().map((entry) => entry.reason)).toEqual(["caught"]);
  });

  test("casts only at open water within reach, with a rod, out of the water", () => {
    const builder = anglerByTheLake();
    cast(builder, [-8, 1, 0]); // dry land
    cast(builder, [40, 0, 0]); // out of reach
    expect(builder.exportState().fishing_lines).toBeUndefined();
    cast(builder, [6, 0, 1], 3); // an empty slot
    expect(builder.exportState().fishing_lines).toBeUndefined();
    const shallow = anglerByTheLake(-0.2);
    cast(shallow, [6, 0, 1]);
    expect(shallow.exportState().fishing_lines).toBeUndefined();
    // Swimming
    const swimmer = anglerByTheLake();
    const state = swimmer.exportState();
    state.player_positions[UID]!.position = [4, -1.7, 0];
    state.player_positions[UID]!.swimming = true;
    cast(swimmer, [8, 0, 1]);
    expect(state.fishing_lines).toBeUndefined();
    expect(swimmer.drainFishingLog()).toEqual([]);
  });

  test("the line is lost putting the rod away, swimming off or walking too far", () => {
    const away = anglerByTheLake();
    cast(away, [6, 0, 1]);
    away.drainFishingLog();
    away.exportState().player_held_items![UID] = { hotbar_slot: 2, item_type_id: null };
    expect(waitFor(away, (entries) => entries.length > 0)).toEqual([{ uid: UID, reason: "dropped", line: null }]);

    const swum = anglerByTheLake();
    cast(swum, [6, 0, 1]);
    swum.drainFishingLog();
    swum.exportState().player_positions[UID]!.swimming = true;
    expect(waitFor(swum, (entries) => entries.length > 0)[0]!.reason).toBe("dropped");

    const far = anglerByTheLake();
    cast(far, [6, 0, 1]);
    far.drainFishingLog();
    far.exportState().player_positions[UID]!.position = [6 - FISHING_LINE_MAX_LENGTH - 1, 1, 1];
    expect(waitFor(far, (entries) => entries.length > 0)[0]!.reason).toBe("snapped");
    expect(far.exportState().fishing_lines).toBeUndefined();
  });

  test("a line goes with its angler", () => {
    const builder = anglerByTheLake();
    cast(builder, [6, 0, 1]);
    builder.leaveGame(UID);
    expect(builder.exportState().fishing_lines).toBeUndefined();
  });

  test("everything a line brings up fits the game state", () => {
    const builder = anglerByTheLake();
    const state = builder.exportState();
    for (const definition of listFishingCatches()) {
      giveInventoryItem(state, UID, definition.item_type_id, 1, 5);
    }
    expect(isValidGameState(state)).toBe(true);
  });
});
