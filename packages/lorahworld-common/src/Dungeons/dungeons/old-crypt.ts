// old-crypt.ts
//
// The Old Crypt: a hand-drawn dungeon, the same halls every time. Adventurers
// arrive in the north-west chamber; slimes ooze through the hall of bones,
// imps haunt the east gallery, goblins have made the ossuary and the
// sepulchre their den, and an evil wizard waits in the tomb to the south,
// beside the rift that opens once the crypt is cleared. Braziers burn in
// the corners of every hall.

import type { IDungeonTypeDefinition } from "../DungeonType";

/** The map (see FIXED_DUNGEON_MAP_LEGEND for "#", ".", "S", "E" and "c"). */
export const OLD_CRYPT_MAP: readonly string[] = [
  "################################",
  "################################",
  "##c.....c####c......####.....c##",
  "##.......####.s...s.####......##",
  "##..SSS...................i...##",
  "##..SSS.........s.............##",
  "##..SSS.......................##",
  "##.......####.s...s.####......##",
  "##c.....c####......c####....i.##",
  "####...########...######......##",
  "####...########...######.i....##",
  "####...########...######c.....##",
  "####...######c.....c######...###",
  "##c.......###.......######...###",
  "##........###.s...s.######...###",
  "##..g.....###.......######...###",
  "##.............i....###.......##",
  "##.....g............###.g...g.##",
  "##..............s.............##",
  "##.g......###..............i..##",
  "##......g.###c.....c..........##",
  "##.......c#####...#####...g...##",
  "#####...#######...#####c.....c##",
  "#####...#######...##############",
  "#####...#c............c#########",
  "#####..................#########",
  "#####...........E......#########",
  "#####......g.........g.#########",
  "#########.......w......#########",
  "#########c............c#########",
  "################################",
  "################################",
];

export const OLD_CRYPT: IDungeonTypeDefinition = {
  dungeon_type_id: "old_crypt",
  display_name: "The Old Crypt",
  description:
    "A forgotten crypt of soot-black halls, the same every time: slimes in the hall of bones, imps in the gallery, goblins in the ossuary and the sepulchre, and an evil wizard in the tomb guarding the way out.",
  terrain_generator_id: "crypt_v1",
  layout: {
    kind: "fixed",
    rows: OLD_CRYPT_MAP,
    monsters: {
      s: "slime",
      i: "imp",
      g: "goblin",
      w: "evil_wizard",
    },
    bosses: ["w"],
  },
  objective: "slay_all",
  wall_height: 4,
  wall_block_type: "DUNGEON_WALL",
  floor_terrain_type: "STONE",
  portal_weight: 1,
  hoard_loot: "dungeon_hoard",
};

export default OLD_CRYPT;
