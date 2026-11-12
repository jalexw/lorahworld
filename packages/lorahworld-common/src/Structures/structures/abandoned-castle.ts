import type { ICastleStructureDefinition } from "../StructureType";
import { ABANDONED_CASTLE_SPAWN_EXCLUSION_CHUNKS } from "../structure-constants";

/**
 * An abandoned castle: the Demon King's castle plan without its moat, in
 * quarriable stone — a crenellated curtain wall four tiles thick, its walk
 * running all the way round through the corner, flank and gatehouse towers
 * and over the gate, enclosing a grassy courtyard with a cobbled path up to
 * the keep and its pillared great hall — raised on a cobblestone plinth over
 * the ground it found and left to ruin: moss and ivy over its walls, cracks
 * where they took a battering, the portcullis rusted fast in the gate, and
 * banners, armour and weapon racks where the garrison left them (the castle
 * blocks — see `@/Blocks/fortress-block-types.ts`). Nobody guards it any
 * more; the chests inside are still full. Built far enough from spawn that a new
 * player has to go looking for one.
 */
export const ABANDONED_CASTLE: ICastleStructureDefinition = {
  structure_id: "abandoned_castle",
  layout: "castle",
  display_name: "Abandoned Castle",
  description:
    "A ruined castle of stone bricks on a cobblestone plinth: a thick curtain wall with towers at its corners, flanks and gate encloses a grassy courtyard and a tall keep. Climb the stairs inside the walls and you can walk the ramparts all the way round, through the towers and over the gate. Its garrison is long gone — its portcullis rusted fast over the gate, ivy climbing its walls, its battlements gapped and its keep crumbling — but not its stores: banners still hang in the great hall over suits of armour standing guard, a treasure chest waits at its head, more in the corners, and the stone itself is anyone's to quarry.",
  castle: {
    shape: {
      castle_width: [29, 35],
      castle_depth: [31, 37],
      moat_width: [0, 0],
      moat_depth: 0,
      bank_width: 2,
      approach_depth: 4,
      wards: [1, 1],
      throne_room_width: [9, 11],
      throne_room_depth: [9, 11],
      tower_height: 11,
      keep_height: 10,
      rim_wall: null,
      curtain_wall_thickness: 4,
      corner_tower_size: 5,
      flank_tower_size: 5,
    },
    wall_height: 5,
    gate_height: 4,
    wall_walk_headroom: 4,
    max_foundation_levels: 2,
    treasure_loot: "castle_treasure",
    storeroom_loot: "castle_storeroom",
    storeroom_chests: [2, 3],
  },
  spawn_exclusion_chunk_radius: ABANDONED_CASTLE_SPAWN_EXCLUSION_CHUNKS,
  garrison: [],
  trigger_radius: 0,
  garrison_spawn_radius: 0,
  respawn_seconds: 0,
};

export default ABANDONED_CASTLE;
