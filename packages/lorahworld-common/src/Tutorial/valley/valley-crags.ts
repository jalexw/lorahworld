// valley-crags.ts
//
// The ridge of crags crowning the rim (`VALLEY_CRAG_BAND`): every block
// column whose middle lies in the band, a stack of rock on the rim's level
// ground, its height rolling from 4 to 7 along the ridge (smooth noise, a
// little jitter) so it reads as a rocky crest rather than a wall. The band
// is two columns thick all the way round, so there is no gap to squeeze
// through, and no stack can be jumped — this, not the walls (smooth ground
// can be climbed however steep), is what keeps everyone in the vale. It is
// set back from the rim's edge, so from the valley floor the lip hides it.

import { createWorldBlock, type WorldBlockDefinition } from "@/Blocks/Block";
import { VALLEY_CRAG_BAND, VALLEY_CRAG_HEIGHT, VALLEY_SPINE } from "./valley-plan";
import { valleyEdgeDistance } from "./valley-spine";
import { valleyCellHash, valleyRestingCellY } from "./valley-cells";
import { valueNoise2d } from "@/Terrain/ChunkTerrainGenerator/noise";

/** Whether a block column is one of the crags'. */
export function isValleyCragCell(cell_x: number, cell_z: number): boolean {
  const d: number = valleyEdgeDistance(cell_x + 0.5, cell_z + 0.5);
  return d >= VALLEY_CRAG_BAND[0] && d < VALLEY_CRAG_BAND[1];
}

/** The box every crag column lies in (the spine's reach, plus the band). */
export function valleyCragBounds(): { min_x: number; min_z: number; max_x: number; max_z: number } {
  const reach: number = Math.max(...VALLEY_SPINE.map((point) => point.half_width)) + VALLEY_CRAG_BAND[1] + 1;
  return {
    min_x: Math.floor(Math.min(...VALLEY_SPINE.map((point) => point.x)) - reach),
    min_z: Math.floor(Math.min(...VALLEY_SPINE.map((point) => point.z)) - reach),
    max_x: Math.ceil(Math.max(...VALLEY_SPINE.map((point) => point.x)) + reach),
    max_z: Math.ceil(Math.max(...VALLEY_SPINE.map((point) => point.z)) + reach),
  };
}

/** Every crag's blocks. */
export function valleyCragBlocks(): WorldBlockDefinition[] {
  const blocks: WorldBlockDefinition[] = [];
  const bounds = valleyCragBounds();
  const [low, high] = VALLEY_CRAG_HEIGHT;
  for (let x = bounds.min_x; x <= bounds.max_x; x++) {
    for (let z = bounds.min_z; z <= bounds.max_z; z++) {
      if (!isValleyCragCell(x, z)) {
        continue;
      }
      const base: number = valleyRestingCellY(x, z);
      const roll: number = 0.8 * valueNoise2d(0xc7a95, x, z, 6) + 0.2 * valleyCellHash(x, z, 1);
      const height: number = low + Math.min(high - low, Math.floor(roll * (high - low + 1)));
      for (let up = 0; up < height; up++) {
        const mossy: boolean = valleyCellHash(x, z + up * 101, 2) < 0.3;
        blocks.push(createWorldBlock(mossy ? "MOSSY_STONE" : "STONE", [x, base + up, z]));
      }
    }
  }
  return blocks;
}
