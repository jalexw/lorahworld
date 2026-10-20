// barrow.ts
//
// The Barrow: a procedural dungeon, an earthen burial mound of mossy
// fieldstone halls, different behind every rift. Five to eight burial
// chambers are joined by corridors; skeletons rise in every one, with the
// odd slime in the damp and wraiths drifting between the graves, and the
// barrow-king's shade — a wraith — waits in the deepest chamber beside the
// way out. Rolled from the dungeon world's seed like the Catacombs.

import type { IDungeonTypeDefinition } from "../DungeonType";

export const BARROW: IDungeonTypeDefinition = {
  dungeon_type_id: "barrow",
  display_name: "The Barrow",
  description:
    "A sunken barrow of mossy fieldstone, never the same twice: burial chambers where skeletons rise from their graves and wraiths drift between them hurling grave-cold gusts, and the barrow-king's shade — a wraith — guarding the way out.",
  terrain_generator_id: "barrows_v1",
  layout: {
    kind: "procedural",
    width: 44,
    depth: 44,
    room_count: [5, 8],
    room_size: [5, 9],
    corridor_width: 3,
    monsters_per_room: [2, 4],
    roster: [
      { mob_type_id: "skeleton", spawn_weight: 6 },
      { mob_type_id: "slime", spawn_weight: 2 },
      { mob_type_id: "wraith", spawn_weight: 2 },
    ],
    boss: "wraith",
    braziers_per_room: [1, 2],
  },
  objective: "slay_all",
  wall_height: 4,
  wall_block_type: "BARROW_WALL",
  floor_terrain_type: "DIRT",
  portal_weight: 2,
  hoard_loot: "dungeon_hoard",
};

export default BARROW;
