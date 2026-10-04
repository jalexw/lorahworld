import type { ICastleStructureDefinition } from "../StructureType";
import { ABANDONED_CASTLE_SPAWN_EXCLUSION_CHUNKS } from "../structure-constants";

/**
 * An abandoned castle: the Demon King's castle plan rolled smaller, without
 * its moat, in quarriable stone — a crenellated curtain wall with corner
 * and flank towers and a gatehouse, one or two courtyards, and a keep with
 * a pillared great hall — raised on a cobblestone plinth over the ground it
 * found and left to ruin. Nobody guards it any more; the chests inside are
 * still full. Built far enough from spawn that a new player has to go
 * looking for one.
 */
export const ABANDONED_CASTLE: ICastleStructureDefinition = {
  structure_id: "abandoned_castle",
  layout: "castle",
  display_name: "Abandoned Castle",
  description:
    "A ruined castle of stone bricks on a cobblestone plinth, its towers broken-topped and its battlements gapped, grass pushing up through the courtyard paving. Its garrison is long gone, but not its stores: a treasure chest waits at the head of the great hall, more in the corners, and the stone itself is anyone's to quarry. Climb the stairs inside the walls to walk the ramparts.",
  castle: {
    shape: {
      castle_width: [21, 27],
      castle_depth: [25, 31],
      moat_width: [0, 0],
      moat_depth: 0,
      bank_width: 2,
      approach_depth: 4,
      wards: [1, 2],
      throne_room_width: [7, 9],
      throne_room_depth: [7, 9],
      tower_height: 6,
      keep_height: 6,
      rim_wall: null,
    },
    wall_height: 4,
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
