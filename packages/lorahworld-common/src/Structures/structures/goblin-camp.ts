import type { IFixedStructureDefinition, IStructureBlock } from "../StructureType";
import { HOSTILE_STRUCTURE_SPAWN_EXCLUSION_CHUNKS } from "../structure-constants";

/**
 * Where the camp's furniture stands around the fire: four log seats at the
 * diagonals, loose stones kicked about, and a little lean-to of log posts
 * under a leafy roof off to the east.
 */
function goblinCampBlocks(): IStructureBlock[] {
  const blocks: IStructureBlock[] = [
    { offset: [0, 0, 0], block_type: "CAMPFIRE" },
    // Log seats round the fire
    { offset: [2, 0, 2], block_type: "WOOD_LOG" },
    { offset: [-2, 0, 2], block_type: "WOOD_LOG" },
    { offset: [2, 0, -2], block_type: "WOOD_LOG" },
    { offset: [-2, 0, -2], block_type: "WOOD_LOG" },
    // Stones scattered about the camp
    { offset: [1, 0, -2], block_type: "STONES" },
    { offset: [-2, 0, 0], block_type: "STONES" },
    { offset: [2, 0, 0], block_type: "STONES" },
    { offset: [-1, 0, 3], block_type: "STONES" },
  ];
  // The lean-to: two-high log posts with a leaf roof over them
  for (const dz of [-1, 1] as const) {
    blocks.push({ offset: [3, 0, dz], block_type: "WOOD_LOG" });
    blocks.push({ offset: [3, 1, dz], block_type: "WOOD_LOG" });
  }
  for (const dx of [2, 3] as const) {
    for (const dz of [-1, 0, 1] as const) {
      blocks.push({ offset: [dx, 2, dz], block_type: "LEAVES" });
    }
  }
  return blocks;
}

/**
 * A goblin camp: a campfire ringed by log seats and scattered stones, with a
 * lean-to at its edge. Three goblins come out to meet anyone who wanders in.
 */
export const GOBLIN_CAMP: IFixedStructureDefinition = {
  structure_id: "goblin_camp",
  layout: "fixed",
  display_name: "Goblin Camp",
  description:
    "A campfire burning in a ring of log seats and scattered stones, with a leafy lean-to at its edge. Goblins gather here — come close and they rush out to defend it.",
  blocks: goblinCampBlocks(),
  clear_radius: 3,
  spawn_exclusion_chunk_radius: HOSTILE_STRUCTURE_SPAWN_EXCLUSION_CHUNKS,
  garrison: [{ mob_type_id: "goblin", count: 3 }],
  trigger_radius: 20,
  garrison_spawn_radius: 3,
  respawn_seconds: 300,
};

export default GOBLIN_CAMP;
