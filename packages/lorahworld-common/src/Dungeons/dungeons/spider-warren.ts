// spider-warren.ts
//
// The Spider Warren: a procedural dungeon of many small chambers joined by
// tunnels a single block wide, walled in cobwebbed rock — cramped, and
// crawling with cave spiders, the bones of those who came before rattling
// among them. The broodmother waits in the chamber deepest inside, beside
// the way out. Rolled from the dungeon world's seed like the Catacombs.

import type { IDungeonTypeDefinition } from "../DungeonType";

export const SPIDER_WARREN: IDungeonTypeDefinition = {
  dungeon_type_id: "spider_warren",
  display_name: "The Spider Warren",
  description:
    "A maze of cobwebbed chambers joined by tunnels barely a body wide, never the same twice, crawling with cave spiders and the skeletons of earlier adventurers — and the broodmother herself, waiting in the deepest chamber beside the way out.",
  terrain_generator_id: "spider_warren_v1",
  layout: {
    kind: "procedural",
    width: 50,
    depth: 50,
    room_count: [8, 12],
    room_size: [5, 7],
    corridor_width: 1,
    monsters_per_room: [1, 3],
    roster: [
      { mob_type_id: "cave_spider", spawn_weight: 7 },
      { mob_type_id: "skeleton", spawn_weight: 2 },
    ],
    boss: "broodmother",
    braziers_per_room: [1, 2],
  },
  objective: "slay_all",
  wall_height: 3,
  wall_block_type: "WEBBED_WALL",
  floor_terrain_type: "GRAVEL",
  portal_weight: 2,
  hoard_loot: "dungeon_hoard",
};

export default SPIDER_WARREN;
