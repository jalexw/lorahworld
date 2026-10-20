// dungeon-hoard-chest.ts
//
// The reward for clearing a dungeon: once its objective is met, a chest
// filled from the dungeon's hoard loot table (always a grimoire — see
// `@/Structures/loot`) appears on its hoard tile beside the way out
// (`@/Dungeons/dungeon-hoard`). Like the exit arch it is the world's own
// doing — an ephemeral edit by nobody — and it is placed once: a chest
// already standing there (looted or not) is left alone. The contents are
// rolled from the dungeon world's id, so the same dungeon always holds the
// same hoard.

import type { ILorahworldServerGameState } from "../../game-state-schema";
import type { TBlockEditLogEntry } from "@/Blocks/BlockEditLogEntry";
import { blockCellChunkId, createWorldBlock } from "@/Blocks/Block";
import { CHEST_CAPACITY } from "@/Blocks/chest-block-types";
import { getWorldBlock, setWorldBlock } from "@/Blocks/WorldBlockData";
import type { IDungeonLayout } from "@/Dungeons/DungeonLayout";
import { dungeonTileFloorCell } from "@/Dungeons/DungeonLayout";
import { dungeonHoardFacing, dungeonHoardTile } from "@/Dungeons/dungeon-hoard";
import type { LootTableId } from "@/Structures/loot/LootTable";
import { rollLootContents } from "@/Structures/loot/roll-loot";
import { createSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import { hashStringToSeed } from "@/Terrain/ChunkTerrainGenerator/noise";

/** Salts the world's seed for its hoard, apart from its layout. */
const HOARD_SALT = 0x4b0a_7d15 as const satisfies number;

/**
 * Put the hoard chest on its tile if it is not there yet and its chunk is
 * streamed. Returns whether it was placed this time.
 */
export function placeDungeonHoardIfDue(
  state: ILorahworldServerGameState,
  chunk_size: number,
  layout: IDungeonLayout,
  loot: LootTableId,
  logBlockEdit: (entry: TBlockEditLogEntry) => void,
): boolean {
  const tile = dungeonHoardTile(layout);
  if (!tile) {
    return false;
  }
  const cell = dungeonTileFloorCell(tile);
  const [x, , z] = cell;
  if (!state.terrain.chunks[blockCellChunkId(x, z, chunk_size)] || getWorldBlock(state.blocks, cell)) {
    return false;
  }
  const random = createSeededRandom((hashStringToSeed(state.world) ^ HOARD_SALT) >>> 0);
  const block = createWorldBlock("CHEST", cell, {
    facing: dungeonHoardFacing(layout, tile),
    contents: rollLootContents(loot, CHEST_CAPACITY, random),
  });
  setWorldBlock(state.blocks, block, chunk_size);
  logBlockEdit({ kind: "blockPlaced", block, by_uid: null, ephemeral: true });
  return true;
}
