// dungeon-terrain-generators.ts
//
// One terrain generator per dungeon type, built from its definition, for the
// terrain generator registry to resolve (dungeon worlds are stored with
// their dungeon's generator) while keeping them out of the public listing —
// nobody creates a dungeon world by picking a generator; rifts do.

import type { IChunkTerrainGenerator } from "@/Terrain/ChunkTerrainGenerator/IChunkTerrainGenerator";
import { listDungeonTypeDefinitions } from "./dungeons/registry";
import { createDungeonTerrainGenerator } from "./dungeon-terrain-generator";

let generators: readonly IChunkTerrainGenerator[] | null = null;

export function listDungeonTerrainGenerators(): readonly IChunkTerrainGenerator[] {
  return (generators ??= listDungeonTypeDefinitions().map(createDungeonTerrainGenerator));
}
