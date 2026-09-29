import { describe, expect, test } from "bun:test";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import type { ILorahworldServerGameState } from "./game-state-schema";
import isValidGameState from "./is-valid-game-state";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import type { WorldJoinRequest } from "@/SocketEvents/JoinGameRequest";
import { DefaultCharacterAppearance } from "@/player";
import {
  HOSTILE_STRUCTURE_SPAWN_EXCLUSION_CHUNKS,
  STRUCTURE_GARRISON_CHECK_INTERVAL_SECONDS,
  getStructureDefinition,
  structureSiteKey,
  type IStructurePlan,
} from "@/Structures";
import { secondsToTicks } from "@/Combat/combat-constants";
import type { MobSpawningSetting } from "@/WorldDefinition";
import { hashStringToSeed, resolveTerrainGenerator } from "@/Terrain/ChunkTerrainGenerator";
import { BIOMES_TERRAIN_GENERATOR_ID } from "@/Terrain/ChunkTerrainGenerator/biomes/constants";
import { blockCellCenter } from "@/Blocks/Block";
import { damageMob } from "./simulation/apply-damage";
import { listStructuresNear, structureGarrisonSize } from "./simulation/spawn-structure-garrisons";

const config = MockServerConfig;
const WORLD_ID = "example";
const PLAYER = "11111111-1111-1111-1111-111111111111";
const SEED = hashStringToSeed(WORLD_ID);
const GENERATOR = resolveTerrainGenerator(BIOMES_TERRAIN_GENERATOR_ID);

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

const nearest_structures = new Map<string, IStructurePlan>();

/**
 * The nearest planned structure of a kind to the world origin. Garrisoned
 * structures keep out of the starting lands, so the search starts at the
 * edge of the exclusion and widens until it finds one (the scan is not
 * cheap, so each kind is looked up once).
 */
function findStructure(structure_id: IStructurePlan["structure_id"]): IStructurePlan {
  const cached = nearest_structures.get(structure_id);
  if (cached) {
    return cached;
  }
  const exclusion: number =
    HOSTILE_STRUCTURE_SPAWN_EXCLUSION_CHUNKS * config.chunk_size;
  for (let radius = exclusion * 1.5; radius <= exclusion * 8; radius *= 2) {
    const plans = listStructuresNear(
      GENERATOR,
      { config, seed: SEED, isTerrainIdTaken: () => false },
      [0, 0, 0],
      radius,
    ).filter((plan) => plan.structure_id === structure_id);
    const nearest = plans.sort(
      (a, b) => Math.hypot(a.anchor[0], a.anchor[2]) - Math.hypot(b.anchor[0], b.anchor[2]),
    )[0];
    if (nearest) {
      nearest_structures.set(structure_id, nearest);
      return nearest;
    }
  }
  throw new Error(`No ${structure_id} within reach of spawn`);
}

function builderWithPlayerAt(
  position: [number, number, number],
  mob_spawning: MobSpawningSetting = "standard",
): LorahworldServerGameStateBuilder {
  const builder = LorahworldServerGameStateBuilder.defaultGameStateBuilder({
    world_id: WORLD_ID,
    config,
    logger,
  }) as LorahworldServerGameStateBuilder;
  builder.joinGame(joinRequestFor(PLAYER));
  builder.spawnPlayerImmediate(PLAYER);
  const state = builder.exportState();
  state.mob_spawning = mob_spawning;
  state.terrain_generator = BIOMES_TERRAIN_GENERATOR_ID;
  state.player_positions[PLAYER]!.position = position;
  return builder;
}

/** Run the garrison step through one check interval. */
function runGarrisonCheck(builder: LorahworldServerGameStateBuilder): void {
  const state = builder.exportState();
  const interval = secondsToTicks(STRUCTURE_GARRISON_CHECK_INTERVAL_SECONDS, config.tickrate);
  for (let i = 0; i <= interval; i++) {
    builder.maybeSpawnStructureGarrisons();
    state.server_tick += 1;
  }
}

function standAt(plan: IStructurePlan, distance: number): [number, number, number] {
  return [blockCellCenter(plan.anchor[0]) + distance, 0, blockCellCenter(plan.anchor[2])];
}

function garrisonOf(state: ILorahworldServerGameState, key: string) {
  return Object.values(state.mobs).filter((mob) => mob.structure_site_key === key);
}

describe("structure garrisons", () => {
  test("a player coming within the trigger radius rouses the full garrison, posted around the anchor with it as home", () => {
    const plan = findStructure("goblin_camp");
    const definition = getStructureDefinition("goblin_camp");
    const builder = builderWithPlayerAt(standAt(plan, definition.trigger_radius - 1));
    runGarrisonCheck(builder);

    const state = builder.exportState();
    const key = structureSiteKey(plan);
    const guards = garrisonOf(state, key);
    expect(guards).toHaveLength(structureGarrisonSize(definition));
    expect(guards.every((mob) => mob.mob_type_id === "goblin")).toBeTrue();
    for (const guard of guards) {
      const dx = guard.position[0] - blockCellCenter(plan.anchor[0]);
      const dz = guard.position[2] - blockCellCenter(plan.anchor[2]);
      expect(Math.hypot(dx, dz)).toBeCloseTo(definition.garrison_spawn_radius, 5);
      expect(guard.home_position).toBeDefined();
    }
    expect(state.structure_sites[key]).toMatchObject({
      structure_id: "goblin_camp",
      anchor: plan.anchor,
      slain: 0,
    });
    expect(state.structure_sites[key]!.mob_ids.sort()).toEqual(
      guards.map((g) => g.mob_id).sort(),
    );
    expect(isValidGameState(state)).toBeTrue();

    // A standing garrison is never doubled
    runGarrisonCheck(builder);
    expect(garrisonOf(builder.exportState(), key)).toHaveLength(guards.length);
  });

  test("a player just outside the trigger radius rouses nobody", () => {
    const plan = findStructure("goblin_camp");
    const definition = getStructureDefinition("goblin_camp");
    const builder = builderWithPlayerAt(standAt(plan, definition.trigger_radius + 2));
    runGarrisonCheck(builder);
    expect(Object.keys(builder.exportState().mobs)).toHaveLength(0);
    expect(builder.exportState().structure_sites).toEqual({});
  });

  test("peaceful and no-mobs worlds post no guards", () => {
    const plan = findStructure("goblin_camp");
    for (const setting of ["peaceful", "no-mobs"] as const) {
      const builder = builderWithPlayerAt(standAt(plan, 1), setting);
      runGarrisonCheck(builder);
      expect(Object.keys(builder.exportState().mobs)).toHaveLength(0);
    }
  });

  test("wizard totems are manned by evil wizards", () => {
    const plan = findStructure("wizard_totem");
    const builder = builderWithPlayerAt(standAt(plan, 2));
    runGarrisonCheck(builder);
    const guards = garrisonOf(builder.exportState(), structureSiteKey(plan));
    expect(guards.map((g) => g.mob_type_id)).toEqual(["evil_wizard", "evil_wizard"]);
  });

  test("slaying the whole garrison clears the site until its respawn time; despawned guards are replaced at once", () => {
    const plan = findStructure("goblin_camp");
    const definition = getStructureDefinition("goblin_camp");
    const builder = builderWithPlayerAt(standAt(plan, 2));
    runGarrisonCheck(builder);
    const state = builder.exportState();
    const key = structureSiteKey(plan);
    const [first, ...rest] = garrisonOf(state, key);

    // One guard wanders off and is culled: it is replaced on the next check
    delete state.mobs[first!.mob_id];
    runGarrisonCheck(builder);
    expect(garrisonOf(state, key)).toHaveLength(structureGarrisonSize(definition));
    expect(state.structure_sites[key]!.slain).toBe(0);

    // Every guard falls in battle: the site is cleared
    const log: unknown[] = [];
    for (const guard of garrisonOf(state, key)) {
      damageMob({ state, log: (e) => log.push(e) }, guard.mob_id, 9999, {
        kind: "player",
        uid: PLAYER,
      });
    }
    expect(rest.every((g) => !state.mobs[g.mob_id])).toBeTrue();
    expect(state.structure_sites[key]!.slain).toBe(structureGarrisonSize(definition));
    runGarrisonCheck(builder);
    expect(garrisonOf(state, key)).toHaveLength(0);
    expect(state.structure_sites[key]!.respawn_at_tick).toBeGreaterThan(state.server_tick);

    // ...until the respawn time has passed
    state.server_tick = state.structure_sites[key]!.respawn_at_tick!;
    runGarrisonCheck(builder);
    expect(garrisonOf(state, key)).toHaveLength(structureGarrisonSize(definition));
    expect(state.structure_sites[key]!.slain).toBe(0);
    expect(state.structure_sites[key]!.respawn_at_tick).toBeUndefined();
    expect(isValidGameState(state)).toBeTrue();
  });
});
