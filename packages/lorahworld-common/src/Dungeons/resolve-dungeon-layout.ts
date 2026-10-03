// resolve-dungeon-layout.ts
//
// A dungeon world's layout, from its dungeon type and its seed (the hash of
// the world id, the same seed its terrain is generated from): a hand-drawn
// map parsed, or a procedural one (rooms and corridors, or a castle) rolled. The terrain generator (per chunk)
// and the simulation (per tick) both ask, so layouts are cached — a world
// keeps the same layout for its whole life.

import type { DungeonTypeId, IDungeonTypeDefinition } from "./DungeonType";
import type { IDungeonLayout } from "./DungeonLayout";
import { getDungeonTypeDefinition } from "./dungeons/registry";
import { parseDungeonMap } from "./parse-dungeon-map";
import { generateProceduralDungeonLayout } from "./procedural/procedural-dungeon-layout";
import { generateCastleDungeonLayout } from "./castle/castle-dungeon-layout";

/** How many layouts are kept (a server runs a handful of dungeons at once). */
const MAX_CACHED_DUNGEON_LAYOUTS = 64 as const satisfies number;

const cache = new Map<string, IDungeonLayout>();

function buildLayout(definition: IDungeonTypeDefinition, seed: number): IDungeonLayout {
  const spec = definition.layout;
  switch (spec.kind) {
    case "fixed":
      return parseDungeonMap(spec);
    case "procedural":
      return generateProceduralDungeonLayout(spec, seed);
    case "castle":
      return generateCastleDungeonLayout(spec, seed, {
        block_type: definition.wall_block_type,
        height: definition.wall_height,
      });
  }
}

export function resolveDungeonLayout(
  dungeon_type_id: DungeonTypeId,
  seed: number,
): IDungeonLayout {
  const definition = getDungeonTypeDefinition(dungeon_type_id);
  // A hand-drawn map is the same whatever the seed
  const key: string =
    definition.layout.kind === "fixed" ? dungeon_type_id : `${dungeon_type_id}:${seed >>> 0}`;
  const cached: IDungeonLayout | undefined = cache.get(key);
  if (cached) {
    // Refresh its place as the most recently used
    cache.delete(key);
    cache.set(key, cached);
    return cached;
  }
  const layout: IDungeonLayout = buildLayout(definition, seed);
  cache.set(key, layout);
  if (cache.size > MAX_CACHED_DUNGEON_LAYOUTS) {
    const oldest: string | undefined = cache.keys().next().value;
    if (oldest !== undefined) {
      cache.delete(oldest);
    }
  }
  return layout;
}
