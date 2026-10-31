// tutorial-tree.ts
//
// The oaks dotted about the tutorial vale's glade (`t` on its map): a trunk
// of logs on the tile under a crown of leaves over and round its top, laid
// as feature blocks on the tile's ground.

import type { DungeonTile } from "@/Dungeons/DungeonLayout";
import type { IDungeonFeatureBlock } from "@/Dungeons/dungeon-layout-features";

/** How tall a tree's trunk stands under its crown. */
export const TUTORIAL_TREE_TRUNK_HEIGHT = 3 as const satisfies number;

/** An oak standing on `tile`, its trunk rising from ground `level`. */
export function treeBlocks(tile: DungeonTile, level: number): IDungeonFeatureBlock[] {
  const [col, row] = tile;
  const blocks: IDungeonFeatureBlock[] = [];
  for (let up = 0; up < TUTORIAL_TREE_TRUNK_HEIGHT; up++) {
    blocks.push({ block_type: "WOOD_LOG", tile, up: level + up });
  }
  const crown: number = level + TUTORIAL_TREE_TRUNK_HEIGHT;
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      blocks.push({ block_type: "LEAVES", tile: [col + dx, row + dz], up: crown });
      if (Math.abs(dx) + Math.abs(dz) <= 1) {
        blocks.push({ block_type: "LEAVES", tile: [col + dx, row + dz], up: crown + 1 });
      }
    }
  }
  return blocks;
}
