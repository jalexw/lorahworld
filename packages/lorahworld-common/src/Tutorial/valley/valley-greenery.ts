// valley-greenery.ts
//
// The vale's trees and flowers. Oaks and birches stand about the floor's
// edges and pines climb the foothills and the cliffs' grassy ledges (never
// the bare rock), a few to every stretch (a jittered
// grid, hashed from the cell — the same vale whatever the world's seed);
// flowers and tall grass dot the level floor. All of it keeps clear of the
// road, the plazas, the pond, the village's pads, the lamp posts and the terrace, and well
// away from the crags on the rim (a tall trunk beside them would be a step
// over them).

import { createWorldBlock, type WorldBlockDefinition } from "@/Blocks/Block";
import type { BlockType } from "@/Blocks/BlockType";
import { treeBlocks } from "@/Terrain/ChunkTerrainGenerator/biomes/tree-shapes/tree-blocks";
import { getTreeKindDefinition } from "@/Terrain/ChunkTerrainGenerator/biomes/tree-shapes/registry";
import type { TreeKind } from "@/Terrain/ChunkTerrainGenerator/biomes/tree-shapes/TreeKind";
import {
  VALLEY_LAMP_POSTS,
  VALLEY_POND,
  VALLEY_RIFT_PLAZA,
  VALLEY_SPAWN_PLAZA,
  VALLEY_SQUARE,
  VALLEY_TERRACE,
  type IValleyRect,
} from "./valley-plan";
import { valleyBuildingPads } from "./valley-ground";
import { valleyEdgeDistance } from "./valley-spine";
import { isValleyRoadCell } from "./valley-surface";
import { valleyCellHash, valleyColumnGround, valleyRestingCellY } from "./valley-cells";
import { valleyCragBounds } from "./valley-crags";

/**
 * How far up the walls trees grow (beyond the floor's edge) — on the grassy
 * ledges, never the rock — and so how far they stay from the crags (no
 * treetop is a step onto them).
 */
export const VALLEY_TREE_LINE = 11 as const satisfies number;
/** A column steeper than this is rock: no tree takes root on it. */
const TREE_MAX_GROUND_RISE = 1;
/** The spacing of the grid trees are jittered on. */
const TREE_SPACING = 5;

const FLOWERS: readonly BlockType[] = ["DAISY", "POPPY", "TULIP", "BLUEBELL", "DANDELION", "CORNFLOWER", "LAVENDER"];

function inRect(rect: IValleyRect, x: number, z: number, margin: number): boolean {
  return x >= rect.min_x - margin && x <= rect.max_x + margin && z >= rect.min_z - margin && z <= rect.max_z + margin;
}

/** Whether a column is kept clear of greenery, `margin` cells round what is built. */
export function isValleyColumnKeptClear(x: number, z: number, margin: number): boolean {
  const cx: number = x + 0.5;
  const cz: number = z + 0.5;
  for (const pad of [VALLEY_SPAWN_PLAZA, VALLEY_SQUARE, VALLEY_RIFT_PLAZA]) {
    if (Math.hypot(cx - pad.x, cz - pad.z) <= pad.radius + margin) {
      return true;
    }
  }
  if (Math.hypot(cx - VALLEY_POND.x, cz - VALLEY_POND.z) <= VALLEY_POND.radius + margin) {
    return true;
  }
  if (VALLEY_LAMP_POSTS.some(([px, , pz]) => Math.abs(px - x) <= margin + 1 && Math.abs(pz - z) <= margin + 1)) {
    return true;
  }
  const terrace: IValleyRect = VALLEY_TERRACE;
  if (inRect(terrace, x, z, margin + 1) || valleyBuildingPads().some((pad) => inRect(pad, x, z, margin))) {
    return true;
  }
  for (let dx = -margin; dx <= margin; dx++) {
    for (let dz = -margin; dz <= margin; dz++) {
      if (isValleyRoadCell(x + dx, z + dz)) {
        return true;
      }
    }
  }
  return false;
}

function treeKindAt(x: number, z: number, d: number): TreeKind {
  if (d >= 1) {
    return "pine";
  }
  return valleyCellHash(x, z, 4) < 0.65 ? "oak" : "birch";
}

/** Every tree's blocks. */
export function valleyTreeBlocks(): WorldBlockDefinition[] {
  const blocks: WorldBlockDefinition[] = [];
  const bounds = valleyCragBounds();
  for (let gx = Math.floor(bounds.min_x / TREE_SPACING); gx * TREE_SPACING <= bounds.max_x; gx++) {
    for (let gz = Math.floor(bounds.min_z / TREE_SPACING); gz * TREE_SPACING <= bounds.max_z; gz++) {
      const x: number = gx * TREE_SPACING + Math.floor(valleyCellHash(gx, gz, 5) * (TREE_SPACING - 1));
      const z: number = gz * TREE_SPACING + Math.floor(valleyCellHash(gx, gz, 6) * (TREE_SPACING - 1));
      const d: number = valleyEdgeDistance(x + 0.5, z + 0.5);
      // Thick on the floor's edges and the lower walls, sparse out on the floor
      const chance: number = d < -4 ? 0.12 : d <= VALLEY_TREE_LINE ? 0.75 : 0;
      if (valleyCellHash(gx, gz, 7) >= chance || isValleyColumnKeptClear(x, z, 3)) {
        continue;
      }
      const ground = valleyColumnGround(x, z);
      if (ground.max - ground.min > TREE_MAX_GROUND_RISE) {
        continue;
      }
      const kind: TreeKind = treeKindAt(x, z, d);
      const variants = getTreeKindDefinition(kind).variants.filter((variant) => variant.trunk_height[1] <= 6);
      const variant = variants[Math.floor(valleyCellHash(gx, gz, 8) * variants.length)]!;
      const [low, high] = variant.trunk_height;
      blocks.push(
        ...treeBlocks({
          kind,
          variant: variant.id,
          trunk_x: x,
          trunk_z: z,
          base_y: valleyRestingCellY(x, z),
          trunk_height: low + Math.floor(valleyCellHash(gx, gz, 9) * (high - low + 1)),
          seed: Math.floor(valleyCellHash(gx, gz, 10) * 0x7fffffff),
        }),
      );
    }
  }
  return blocks;
}

/** Flowers and tall grass about the level floor. */
export function valleyFlowerBlocks(): WorldBlockDefinition[] {
  const blocks: WorldBlockDefinition[] = [];
  const bounds = valleyCragBounds();
  for (let x = bounds.min_x; x <= bounds.max_x; x++) {
    for (let z = bounds.min_z; z <= bounds.max_z; z++) {
      const roll: number = valleyCellHash(x, z, 11);
      if (roll >= 0.09 || valleyEdgeDistance(x + 0.5, z + 0.5) > -1) {
        continue;
      }
      const ground = valleyColumnGround(x, z);
      if (ground.max - ground.min > 0.5 || isValleyColumnKeptClear(x, z, 0)) {
        continue;
      }
      const block_type: BlockType =
        roll < 0.035 ? FLOWERS[Math.floor(valleyCellHash(x, z, 12) * FLOWERS.length)]! : "TALL_GRASS";
      blocks.push(createWorldBlock(block_type, [x, valleyRestingCellY(x, z), z]));
    }
  }
  return blocks;
}
