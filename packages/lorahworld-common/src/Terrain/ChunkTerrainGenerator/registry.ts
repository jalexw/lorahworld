import type { TerrainGeneratorId } from "@/Terrain/TerrainGeneratorId";
import type { IChunkTerrainGenerator } from "./IChunkTerrainGenerator";
import FlatTerrainGenerator from "./flat-terrain-generator";
import HillsTerrainGenerator from "./hills-terrain-generator";
import BiomesTerrainGenerator, {
  SmoothBiomesTerrainGenerator,
  SMOOTH_BIOMES_TERRAIN_GENERATOR_ID,
} from "./biomes-terrain-generator";
import { listTestWorldTerrainGenerators } from "@/TestWorlds/registry";
import { listDungeonTerrainGenerators } from "@/Dungeons/dungeon-terrain-generators";
import { listTutorialTerrainGenerators } from "@/Tutorial/tutorial-terrain-generator";

/**
 * The generator new worlds take. Existing worlds keep the generator stored
 * on their row, so changing this never changes a world already generated.
 */
export const DEFAULT_TERRAIN_GENERATOR_ID: TerrainGeneratorId =
  SMOOTH_BIOMES_TERRAIN_GENERATOR_ID;

function toGeneratorMap(
  generators: readonly IChunkTerrainGenerator[],
): ReadonlyMap<TerrainGeneratorId, IChunkTerrainGenerator> {
  return new Map<TerrainGeneratorId, IChunkTerrainGenerator>(
    generators.map((generator): [TerrainGeneratorId, IChunkTerrainGenerator] => [
      generator.id,
      generator,
    ]),
  );
}

// The world generators players and admins see: listed in the wiki and used
// for ordinary worlds.
const TERRAIN_GENERATORS: ReadonlyMap<TerrainGeneratorId, IChunkTerrainGenerator> =
  toGeneratorMap([
    FlatTerrainGenerator,
    HillsTerrainGenerator,
    BiomesTerrainGenerator,
    SmoothBiomesTerrainGenerator,
  ]);

// The hardcoded test worlds' fixture generators (see @/TestWorlds): fully
// resolvable — so a server can store and serve a test world like any other —
// but kept out of the public listing above. Gathered on first use rather
// than at load: the test worlds import the terrain modules this registry is
// part of, so whichever of the two a program happens to load first, the
// other is still mid-load at that point.
let testWorldTerrainGenerators: ReadonlyMap<
  TerrainGeneratorId,
  IChunkTerrainGenerator
> | null = null;

function getTestWorldTerrainGenerators(): ReadonlyMap<
  TerrainGeneratorId,
  IChunkTerrainGenerator
> {
  return (testWorldTerrainGenerators ??= toGeneratorMap(
    listTestWorldTerrainGenerators(),
  ));
}

// The dungeons' generators (see @/Dungeons), one per dungeon type: resolvable
// — a dungeon world is stored with its dungeon's generator — but unlisted,
// since dungeon worlds are only ever made by stepping through a rift.
// Gathered on first use for the same load-order reason as the test worlds'.
let dungeonTerrainGenerators: ReadonlyMap<
  TerrainGeneratorId,
  IChunkTerrainGenerator
> | null = null;

function getDungeonTerrainGenerators(): ReadonlyMap<
  TerrainGeneratorId,
  IChunkTerrainGenerator
> {
  return (dungeonTerrainGenerators ??= toGeneratorMap(
    listDungeonTerrainGenerators(),
  ));
}

// The tutorial world's generator (see @/Tutorial): resolvable — the
// tutorial world is stored with it — but unlisted, since the server makes
// the one tutorial world itself. Gathered on first use for the same
// load-order reason as the test worlds'.
let tutorialTerrainGenerators: ReadonlyMap<
  TerrainGeneratorId,
  IChunkTerrainGenerator
> | null = null;

function getTutorialTerrainGenerators(): ReadonlyMap<
  TerrainGeneratorId,
  IChunkTerrainGenerator
> {
  return (tutorialTerrainGenerators ??= toGeneratorMap(
    listTutorialTerrainGenerators(),
  ));
}

/**
 * Ids of the world generators (the public set — test world fixture,
 * dungeon and tutorial generators resolve but are not listed here).
 */
export function listTerrainGeneratorIds(): readonly TerrainGeneratorId[] {
  return [...TERRAIN_GENERATORS.keys()];
}

/** Every registered world generator, in registration order. */
export function listTerrainGenerators(): readonly IChunkTerrainGenerator[] {
  return [...TERRAIN_GENERATORS.values()];
}

export function isKnownTerrainGeneratorId(
  id: string,
): id is TerrainGeneratorId {
  return (
    TERRAIN_GENERATORS.has(id) ||
    getTestWorldTerrainGenerators().has(id) ||
    getDungeonTerrainGenerators().has(id) ||
    getTutorialTerrainGenerators().has(id)
  );
}

/**
 * Look up a terrain generator implementation by id; falls back to the default
 * generator when no id is given.
 */
export function resolveTerrainGenerator(
  id?: TerrainGeneratorId | undefined,
): IChunkTerrainGenerator {
  const generator_id = id ?? DEFAULT_TERRAIN_GENERATOR_ID;
  const generator =
    TERRAIN_GENERATORS.get(generator_id) ??
    getTestWorldTerrainGenerators().get(generator_id) ??
    getDungeonTerrainGenerators().get(generator_id) ??
    getTutorialTerrainGenerators().get(generator_id);
  if (!generator) {
    throw new Error(
      `Unknown terrain generator: '${generator_id}'! Known generators: ${listTerrainGeneratorIds().join(", ")}`,
    );
  }
  return generator;
}
