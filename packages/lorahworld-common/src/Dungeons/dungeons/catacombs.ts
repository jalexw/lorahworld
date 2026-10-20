// catacombs.ts
//
// The Catacombs: a procedural dungeon, different behind every rift. Six to
// nine burial chambers are scattered over a 48×48 map and joined by
// corridors; adventurers arrive in one, the chamber deepest inside on foot
// holds the exit rift and the evil wizard guarding it, and every other
// chamber is stocked with a few slimes, goblins and imps. The layout is
// rolled from the dungeon world's seed (see procedural-dungeon-layout.ts).

import type { IDungeonTypeDefinition } from "../DungeonType";

export const CATACOMBS: IDungeonTypeDefinition = {
  dungeon_type_id: "catacombs",
  display_name: "The Catacombs",
  description:
    "Winding catacombs that are never the same twice: burial chambers joined by dark corridors, each holding a few slimes, goblins or imps, and an evil wizard in the deepest chamber guarding the way out.",
  terrain_generator_id: "catacombs_v1",
  layout: {
    kind: "procedural",
    width: 48,
    depth: 48,
    room_count: [6, 9],
    room_size: [5, 9],
    corridor_width: 3,
    monsters_per_room: [2, 4],
    roster: [
      { mob_type_id: "slime", spawn_weight: 5 },
      { mob_type_id: "goblin", spawn_weight: 4 },
      { mob_type_id: "imp", spawn_weight: 3 },
    ],
    boss: "evil_wizard",
    braziers_per_room: [1, 3],
  },
  objective: "slay_all",
  wall_height: 4,
  wall_block_type: "DUNGEON_WALL",
  floor_terrain_type: "STONE",
  portal_weight: 2,
  hoard_loot: "dungeon_hoard",
};

export default CATACOMBS;
