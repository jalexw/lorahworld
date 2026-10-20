// golem-forge.ts
//
// The Golem Forge: a hand-drawn dungeon, the same halls every time, walled
// in black basalt whose seams still glow and taller than any other.
// Adventurers arrive in the north-west hall; imps tend the cold fires of
// the bellows gallery, stone golems stand guard in the anvil hall,
// skeletons of the forge's last workers haunt the slag pits, and in the
// great forge to the south a golem bigger than its fellows — the forge's
// warden — waits beside the rift that opens once the forge is cleared.

import type { IDungeonTypeDefinition } from "../DungeonType";

/**
 * The map (see FIXED_DUNGEON_MAP_LEGEND for "#", ".", "S", "E" and "c"):
 * "i" imps, "o" stone golems, "k" skeletons and "G" the warden by the exit.
 */
export const GOLEM_FORGE_MAP: readonly string[] = [
  "####################################",
  "####################################",
  "##c......c#####c........c........c##",
  "##........#####....i.......i......##",
  "##..SSS...........................##",
  "##..SSS..........i............i...##",
  "##..SSS..............i............##",
  "##........#####..........i........##",
  "##c......c#####c........c........c##",
  "#####...#####################...####",
  "#####...#####################...####",
  "#####...#####################...####",
  "##c..........c########c..........c##",
  "##............########............##",
  "##...o....o...########...k....k...##",
  "##................................##",
  "##................................##",
  "##......o..................k......##",
  "##............########.........k..##",
  "##c..........c########..k.........##",
  "#######...############c..........c##",
  "#######...################...#######",
  "#######...################...#######",
  "#######...################...#######",
  "####c.......c..........c.......c####",
  "####............................####",
  "####....k......i...........k....####",
  "####.............E..............####",
  "####............................####",
  "####................i...........####",
  "####....k........G.........k....####",
  "####c.......c..........c.......c####",
  "####################################",
  "####################################",
];

export const GOLEM_FORGE: IDungeonTypeDefinition = {
  dungeon_type_id: "golem_forge",
  display_name: "The Golem Forge",
  description:
    "A dwarf-hewn forge of glowing basalt halls, taller than any other dungeon and the same every time: imps in the bellows gallery, stone golems in the anvil hall, skeletons in the slag pits, and the forge's warden — the greatest golem of all — guarding the way out.",
  terrain_generator_id: "golem_forge_v1",
  layout: {
    kind: "fixed",
    rows: GOLEM_FORGE_MAP,
    monsters: {
      i: "imp",
      o: "stone_golem",
      k: "skeleton",
      G: "stone_golem",
    },
    bosses: ["G"],
  },
  objective: "slay_all",
  wall_height: 6,
  wall_block_type: "FORGE_WALL",
  floor_terrain_type: "STONE",
  portal_weight: 1,
  hoard_loot: "dungeon_hoard",
};

export default GOLEM_FORGE;
