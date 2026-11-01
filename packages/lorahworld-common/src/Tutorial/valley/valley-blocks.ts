// valley-blocks.ts
//
// Every block of the vale, worked out once and handed to the terrain
// generator a chunk at a time: what is built first (the village, the
// terrace, the yard, the campfires), then the crags on the rim, the trees
// and the flowers — each claiming only cells nothing before it took.

import {
  blockCellChunkId,
  blockCellKey,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import { valleyVillageBlocks } from "./valley-village";
import { valleyCragBlocks } from "./valley-crags";
import { valleyFlowerBlocks, valleyTreeBlocks } from "./valley-greenery";

let all: readonly WorldBlockDefinition[] | null = null;

/** Every block of the vale, no two in one cell. */
export function valleyBlocks(): readonly WorldBlockDefinition[] {
  if (all) {
    return all;
  }
  const claimed = new Map<string, WorldBlockDefinition>();
  for (const block of [
    ...valleyVillageBlocks(),
    ...valleyCragBlocks(),
    ...valleyTreeBlocks(),
    ...valleyFlowerBlocks(),
  ]) {
    const key: string = blockCellKey(...block.position);
    if (!claimed.has(key)) {
      claimed.set(key, block);
    }
  }
  return (all = [...claimed.values()]);
}

const byChunkSize = new Map<number, ReadonlyMap<string, readonly WorldBlockDefinition[]>>();

/** The vale's blocks in one chunk. */
export function valleyChunkBlocks(chunk_x: number, chunk_y: number, chunk_size: number): WorldBlockDefinition[] {
  let chunks = byChunkSize.get(chunk_size);
  if (!chunks) {
    const grouped = new Map<string, WorldBlockDefinition[]>();
    for (const block of valleyBlocks()) {
      const id: string = blockCellChunkId(block.position[0], block.position[2], chunk_size);
      let list = grouped.get(id);
      if (!list) {
        list = [];
        grouped.set(id, list);
      }
      list.push(block);
    }
    chunks = grouped;
    byChunkSize.set(chunk_size, chunks);
  }
  const id: string = blockCellChunkId(chunk_x * chunk_size, chunk_y * chunk_size, chunk_size);
  return (chunks.get(id) ?? []).map((block) => ({ ...block, position: [...block.position] }));
}
