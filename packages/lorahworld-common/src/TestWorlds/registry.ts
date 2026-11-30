// registry.ts
//
// The hardcoded set of test worlds. Each entry pairs a fixed world id with a
// hand-authored, seed-independent terrain generator laying out an exact
// scene, so e2e gameplay tests get a predictable stage: a server boots one
// with DEFAULT_WORLD_ID=<world_id> (the config loader picks the matching
// generator up automatically), and in-process tests rebuild the identical
// world through the generator directly.
//
// Adding a test world is one fixture module (world + generator) plus an
// entry in TEST_WORLDS below; the terrain generator registry resolves its
// generator from here, while keeping test fixtures out of the world
// generator listing players pick from (the wiki documents them separately,
// clearly tagged as test fixtures).

import type { IChunkTerrainGenerator } from "@/Terrain/ChunkTerrainGenerator/IChunkTerrainGenerator";
import type { WorldId } from "@/WorldDefinition";
import type { ITestWorldDefinition } from "./ITestWorldDefinition";
import FlatTestWorld from "./flat-test-world";
import BridgeTestWorld from "./bridge-test-world";
import ParkourTestWorld from "./parkour-test-world";
import FarmTestWorld from "./farm-test-world";
import LakeTestWorld from "./lake-test-world";

const TEST_WORLDS: ReadonlyMap<WorldId, ITestWorldDefinition> = new Map<
  WorldId,
  ITestWorldDefinition
>(
  [FlatTestWorld, BridgeTestWorld, ParkourTestWorld, FarmTestWorld, LakeTestWorld].map(
    (world): [WorldId, ITestWorldDefinition] => [world.world_id, world],
  ),
);

/** Every hardcoded test world, in registration order. */
export function listTestWorlds(): readonly ITestWorldDefinition[] {
  return [...TEST_WORLDS.values()];
}

export function isTestWorldId(world_id: string): boolean {
  return TEST_WORLDS.has(world_id);
}

/** The test world a world id names, or null for ordinary worlds. */
export function resolveTestWorld(
  world_id: string,
): ITestWorldDefinition | null {
  return TEST_WORLDS.get(world_id) ?? null;
}

/**
 * The test worlds' terrain generators, for the terrain generator registry to
 * make resolvable (they stay out of the world generator listing players pick
 * from; the wiki lists them separately, tagged as test fixtures).
 */
export function listTestWorldTerrainGenerators(): readonly IChunkTerrainGenerator[] {
  return listTestWorlds().map((world) => world.terrain_generator);
}

/** Whether a terrain generator id belongs to a test world fixture. */
export function isTestWorldTerrainGeneratorId(id: string): boolean {
  return listTestWorlds().some((world) => world.terrain_generator.id === id);
}

/**
 * The test world a fixture terrain generator lays out, or null for the
 * ordinary world generators. Each test world has its own generator, so the
 * mapping is one-to-one.
 */
export function resolveTestWorldForTerrainGenerator(
  generator_id: string,
): ITestWorldDefinition | null {
  return (
    listTestWorlds().find(
      (world) => world.terrain_generator.id === generator_id,
    ) ?? null
  );
}
