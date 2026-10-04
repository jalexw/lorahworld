import type { IFixedStructureDefinition, IStructureBlock } from "../StructureType";
import { HOSTILE_STRUCTURE_SPAWN_EXCLUSION_CHUNKS } from "../structure-constants";

/** How many rune-carved blocks tall the totem pole stands. */
export const WIZARD_TOTEM_HEIGHT = 4 as const satisfies number;

/**
 * The totem's plinth: a raised three-by-three slab of stone with the pole
 * rising from its middle, and a stone pillar at each corner carrying a
 * brazier (a campfire) that lights the runes at night.
 */
function wizardTotemBlocks(): IStructureBlock[] {
  const blocks: IStructureBlock[] = [];
  for (const dx of [-1, 0, 1] as const) {
    for (const dz of [-1, 0, 1] as const) {
      blocks.push({ offset: [dx, 0, dz], block_type: "STONE" });
    }
  }
  for (let dy = 1; dy <= WIZARD_TOTEM_HEIGHT; dy++) {
    blocks.push({ offset: [0, dy, 0], block_type: "WIZARD_TOTEM" });
  }
  for (const dx of [-2, 2] as const) {
    for (const dz of [-2, 2] as const) {
      blocks.push({ offset: [dx, 0, dz], block_type: "STONE" });
      blocks.push({ offset: [dx, 1, dz], block_type: "STONE" });
      blocks.push({ offset: [dx, 2, dz], block_type: "CAMPFIRE" });
    }
  }
  return blocks;
}

/**
 * A wizard's totem: a pole of rune-carved stone on a raised plinth, lit by
 * braziers on four corner pillars. Two evil wizards stand watch and hurl
 * fire at anyone who approaches.
 */
export const WIZARD_TOTEM: IFixedStructureDefinition = {
  structure_id: "wizard_totem",
  layout: "fixed",
  display_name: "Wizard Totem",
  description:
    "A pole of dark stone carved with glowing runes, raised on a plinth between four brazier-topped pillars. Evil wizards keep the fires burning — and hurl fireballs at anyone who comes near.",
  blocks: wizardTotemBlocks(),
  clear_radius: 3,
  spawn_exclusion_chunk_radius: HOSTILE_STRUCTURE_SPAWN_EXCLUSION_CHUNKS,
  garrison: [{ mob_type_id: "evil_wizard", count: 2 }],
  trigger_radius: 24,
  garrison_spawn_radius: 4,
  respawn_seconds: 300,
};

export default WIZARD_TOTEM;
