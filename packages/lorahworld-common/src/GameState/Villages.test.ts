import { describe, expect, test } from "bun:test";
import MockServerConfig from "@/tests/MockServerConfig";
import logger from "@/tests/TestsLogger";
import { DUNGEON_TEST_PLAYER, joinRequestFor, streamChunksAround } from "@/tests/dungeon-test-world";
import { secondsToTicks } from "@/Combat/combat-constants";
import { getStructureDefinition, structureFootprint } from "@/Structures";
import type { IVillageStructureDefinition } from "@/Structures/StructureType";
import { villageResidentNpcs } from "@/Villages/village-residents";
import { planBiomeSpawnTown } from "@/Terrain/ChunkTerrainGenerator/biomes/village-sites";
import { smoothBiomeStructureGround } from "@/Terrain/ChunkTerrainGenerator/biomes/smooth/structure-ground";
import { hashStringToSeed } from "@/Terrain/ChunkTerrainGenerator/noise";
import { dungeonGateApproaches, dungeonGateArrivalColumns, dungeonGateFootprint } from "@/Dungeons/dungeon-gate";
import LorahworldServerGameStateBuilder from "./game-state-builder";
import {
  VILLAGE_RESIDENT_CHECK_INTERVAL_SECONDS,
  VILLAGE_RIFT_MARGIN,
  distanceToVillage,
} from "./simulation/villages";
import { findDungeonPortalSpot, findDungeonPortalSpotNear } from "./simulation/dungeon/find-dungeon-portal-spot";
import { riftColumnsAllowedNear } from "./simulation/villages/village-rift-exclusion";
import { resolveOpenDungeonPortal } from "./simulation/dungeon/apply-admin-open-dungeon-portal";

const UID = DUNGEON_TEST_PLAYER;
const WORLD = "village-world";
const CHUNK_SIZE = MockServerConfig.chunk_size;
const town = planBiomeSpawnTown(hashStringToSeed(WORLD), CHUNK_SIZE, smoothBiomeStructureGround);
const TOWN = getStructureDefinition("town") as IVillageStructureDefinition;

/** A biome_v2 overworld with the spawn town streamed in round its one player. */
function townBuilder(stream: boolean = true): LorahworldServerGameStateBuilder {
  const state = LorahworldServerGameStateBuilder.defaultGameState(WORLD, {
    terrain_generator: "biome_v2",
    mob_spawning: "no-mobs",
    dungeon_portals: "enabled",
  });
  if (stream) {
    // Every chunk of the town, and a chunk of the land beyond it
    const { min_x, min_z, max_x, max_z } = structureFootprint(town);
    const reach = Math.max(-min_x, -min_z, max_x, max_z);
    streamChunksAround(state, "biome_v2", [0, 0], Math.ceil(reach / CHUNK_SIZE) + 1);
  }
  const builder = LorahworldServerGameStateBuilder.fromGameState({ state, config: MockServerConfig, logger });
  builder.joinGame(joinRequestFor(UID));
  builder.spawnPlayerImmediate(UID);
  builder.exportState().player_positions[UID]!.position = [0.5, town.anchor[1], 4.5];
  return builder;
}

function nextCheck(builder: LorahworldServerGameStateBuilder): void {
  builder.exportState().server_tick += secondsToTicks(VILLAGE_RESIDENT_CHECK_INTERVAL_SECONDS, MockServerConfig.tickrate);
  builder.maybePostVillageResidents();
}

describe("a village's people", () => {
  test("come out as a player arrives, standing at their posts in the town", () => {
    const builder = townBuilder();
    builder.maybePostVillageResidents();
    const expected = villageResidentNpcs(TOWN, town.village!);
    expect(expected.map((npc): string => npc.npc_type_id).sort()).toEqual(
      ["village_elder", "village_farmer", "village_hunter", "village_innkeeper", "watch_captain"].sort(),
    );
    expect(Object.values(builder.exportState().npcs ?? {})).toEqual(expected);
    expect(builder.drainNpcLog()).toEqual([{ kind: "npcsChanged" }]);
    // ...and stay put, unannounced, while the player is about
    nextCheck(builder);
    expect(builder.drainNpcLog()).toEqual([]);
  });

  test("go home once nobody is near, ending any talk with them", () => {
    const builder = townBuilder();
    builder.maybePostVillageResidents();
    builder.drainNpcLog();
    const state = builder.exportState();
    const elder = Object.values(state.npcs!).find((npc) => npc.npc_type_id === "village_elder")!;
    state.npc_conversations = { [UID]: { npc_id: elder.npc_id, node_id: "greet" } };
    state.player_positions[UID]!.position = [5000.5, 0, 5000.5];
    nextCheck(builder);
    expect(state.npcs).toEqual({});
    expect(state.npc_conversations[UID]).toBeUndefined();
    expect(builder.drainNpcLog()).toEqual([{ kind: "npcsChanged" }]);
  });

  test("never come out where the village was not built (a world generated before villages)", () => {
    const builder = townBuilder(false);
    builder.maybePostVillageResidents();
    expect(builder.exportState().npcs ?? {}).toEqual({});
    expect(builder.drainNpcLog()).toEqual([]);
  });
});

describe("rifts", () => {
  test("never open in the town or beside it, at random", () => {
    const builder = townBuilder();
    const state = builder.exportState();
    const footprint = structureFootprint(town);
    let rolls = 0;
    // Stand at the town's edge, so half of every ring round the player lies inside it — and half on the land beyond
    streamChunksAround(state, "biome_v2", [Math.floor(footprint.max_x / CHUNK_SIZE), 0], 5);
    state.player_positions[UID]!.position = [footprint.max_x - 2, town.anchor[1], 0.5];
    for (let attempt = 0; attempt < 40; attempt++) {
      let seed = attempt * 7919 + 1;
      const roll = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const spot = findDungeonPortalSpot(state, CHUNK_SIZE, [UID], roll, (x, z, radius) =>
        riftColumnsAllowedNear(state, MockServerConfig, x, z, radius),
      );
      if (!spot) continue;
      rolls++;
      for (const [x, z] of [
        ...dungeonGateFootprint(spot.plan),
        ...dungeonGateApproaches(spot.plan),
        ...dungeonGateArrivalColumns(spot.plan),
      ]) {
        expect(distanceToVillage(footprint, x + 0.5, z + 0.5)).toBeGreaterThan(VILLAGE_RIFT_MARGIN);
      }
    }
    expect(rolls).toBeGreaterThan(0);
  });

  test("are refused to an admin standing in a village, and never opened beside one", () => {
    const builder = townBuilder();
    const state = builder.exportState();
    const result = resolveOpenDungeonPortal(
      { state, config: MockServerConfig, logger, livingPlayers: [UID], log: () => {}, logBlockEdit: () => {} },
      { type: "openDungeonPortal", request_id: "r1", uid: UID },
    );
    expect(result).toEqual({ request_id: "r1", ok: false, code: "in_village" });
    // Without the village check the town's open square would take one
    expect(findDungeonPortalSpotNear(state, CHUNK_SIZE, [UID], state.player_positions[UID]!.position)).not.toBeNull();
    expect(
      findDungeonPortalSpotNear(state, CHUNK_SIZE, [UID], state.player_positions[UID]!.position, 0, (x, z, radius) =>
        riftColumnsAllowedNear(state, MockServerConfig, x, z, radius),
      ),
    ).toBeNull();
  });
});
