// Wild turkeys: passive animals that the ambient spawner only puts out by
// day on the autumn forests' fallen leaves (their `spawn_terrain`), in
// their plumages, and that drop meat when hunted.

import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import isValidGameState from "./is-valid-game-state";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import type { TerrainDefinition, TerrainType } from "@/Terrain";
import type { MobTypeId } from "@/Combat/MobType";
import { MOB_SPAWN_MAX_RADIUS } from "@/Combat/combat-constants";
import { TURKEY_MEAT_DROP_RANGE, TURKEY_VARIANTS } from "@/Combat/animal-mob-types";
import { DefaultCharacterAppearance } from "@/player";
import { MIDNIGHT_PHASE, NOON_PHASE } from "@/WorldTime";
import { surfaceTerrainTypeAt } from "./surface-terrain";
import { dropMobLoot } from "./simulation/apply-mob-loot";

const config = MockServerConfig;
const SPAWN_ATTEMPTS = 120;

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

/** A builder with one spawned player at the origin. */
function worldWithPlayer(): {
  builder: LorahworldServerGameStateBuilder;
  state: ILorahworldServerGameState;
} {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: "example",
    config,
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
function carpetSpawnRing(state: ILorahworldServerGameState, terrain_type: TerrainType): void {
  const size = config.chunk_size;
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
 */
function spawnMany(
  builder: LorahworldServerGameStateBuilder,
  state: ILorahworldServerGameState,
): { mob_type_id: MobTypeId; variant_id?: string }[] {
  const spawned: { mob_type_id: MobTypeId; variant_id?: string }[] = [];
  builder.maybeSpawnMobs(); // schedules the first attempt
  for (let attempt = 0; attempt < SPAWN_ATTEMPTS; attempt++) {
    state.server_tick = state.next_mob_spawn_tick!;
    builder.maybeSpawnMobs();
    expect(isValidGameState(state)).toBeTrue();
    for (const [mob_id, mob] of Object.entries(state.mobs)) {
      spawned.push({ mob_type_id: mob.mob_type_id, variant_id: mob.variant_id });
      delete state.mobs[mob_id];
    }
  }
  return spawned;
}

const typesOf = (mobs: readonly { mob_type_id: MobTypeId }[]): Set<MobTypeId> =>
  new Set(mobs.map((mob) => mob.mob_type_id));

describe("Wild turkeys", () => {
  test("forage by day on the autumn forests' fallen leaves, beside the other animals", () => {
    const { builder, state } = worldWithPlayer();
    carpetSpawnRing(state, "AUTUMN_GRASS");
    builder.setDaylightCycle(NOON_PHASE);
    const spawned = spawnMany(builder, state);
    const turkeys = spawned.filter((mob) => mob.mob_type_id === "turkey");
    // Four in ten daytime rolls on its own ground: well clear of zero
    expect(turkeys.length).toBeGreaterThan(SPAWN_ATTEMPTS / 10);
    // The animals that roam anywhere still come out here too
    expect(typesOf(spawned).has("deer") || typesOf(spawned).has("rabbit")).toBeTrue();
    const plumages = new Set<string>(TURKEY_VARIANTS.map((variant) => variant.variant_id));
    for (const turkey of turkeys) {
      expect(plumages.has(turkey.variant_id ?? "")).toBeTrue();
    }
  });

  test("never spawn on any other ground, or where the ground is not loaded", () => {
    for (const terrain_type of ["GRASS", "SNOW", "DRY_GRASS"] as const) {
      const { builder, state } = worldWithPlayer();
      carpetSpawnRing(state, terrain_type);
      builder.setDaylightCycle(NOON_PHASE);
      const spawned = spawnMany(builder, state);
      expect(spawned.length).toBeGreaterThan(0);
      expect(typesOf(spawned).has("turkey")).toBeFalse();
    }
    const { builder, state } = worldWithPlayer();
    state.terrain = { terrains: {}, chunks: {} };
    builder.setDaylightCycle(NOON_PHASE);
    expect(typesOf(spawnMany(builder, state)).has("turkey")).toBeFalse();
  });

  test("keep out of the dark with the other animals", () => {
    const { builder, state } = worldWithPlayer();
    carpetSpawnRing(state, "AUTUMN_GRASS");
    builder.setDaylightCycle(MIDNIGHT_PHASE);
    const spawned = spawnMany(builder, state);
    expect(spawned.length).toBeGreaterThan(0);
    expect(typesOf(spawned).has("turkey")).toBeFalse();
  });

  test("drop meat when hunted", () => {
    const { state } = worldWithPlayer();
    const ids = dropMobLoot(
      { state, config, logger, livingPlayers: [], log: () => {}, roll: () => 0 },
      { mob_type_id: "turkey", position: [3, 0, 3] },
    );
    expect(ids.map((id) => state.dropped_items[id]!.item)).toEqual([
      expect.objectContaining({ item_type_id: "meat", quantity: TURKEY_MEAT_DROP_RANGE[0] }),
    ]);
  });
});

describe("surfaceTerrainTypeAt", () => {
  test("reads the loaded surface under a point, and null off the loaded world", () => {
    const { state } = worldWithPlayer();
    carpetSpawnRing(state, "AUTUMN_GRASS");
    expect(surfaceTerrainTypeAt(state, config.chunk_size, 10.5, -30.25)).toBe("AUTUMN_GRASS");
    expect(surfaceTerrainTypeAt(state, config.chunk_size, 10_000, 10_000)).toBeNull();
  });
});
