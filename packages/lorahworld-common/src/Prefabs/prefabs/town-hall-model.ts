// town-hall-model.ts
//
// The town hall, layer by layer (see `../voxel-model.ts`): the town's great
// landmark, thirteen blocks by nine and two storeys high — stone bricks
// below, clay brick above with stone quoins, a carved string course between
// —, under a slate roof with a tall brick chimney at either gable, and over
// its door a clock tower (`town-hall-roof.ts`). The tower stands a block
// forward of the south front; before it a portico on two stone pillars
// shelters the doorway, three blocks wide and three high up three stone
// steps, and carries a railed balcony. Windows two blocks tall light the
// ground floor and a row over them the upper one, a banner hung between
// each pair in front, roses along the foot of the wall. Inside, on oak
// boards, is the hall: a long table with a dozen chairs, a hearth in the
// west gable with a rug before it, three banners on the north wall over
// bookshelves and two suits of armour, and a flight of oak stairs two wide
// up the east wall, barrels under its top. Upstairs, round a railed
// stairwell, the council's room keeps its records — a wall of bookshelves,
// a chest, a desk — and opens through the tower onto the balcony. The hall
// is four blocks high, the upper floor three and open to the rafters.
// Columns run west to east (the chimneys x - 7 and x + 7, the walls x - 6 ..
// x + 6), rows north to south (the eaves z - 5, the walls z - 4 .. z + 4,
// the tower's front z + 5, the portico z + 6 .. z + 7).

import type { IVoxelModelSpec } from "../voxel-model";
import { TOWN_HALL_ROOF_LAYERS } from "./town-hall-roof";

const EMPTY_ROW = "..............." as const;
const PILLARS = ".....B...B....." as const;

export const TOWN_HALL_MODEL: IVoxelModelSpec = {
  legend: {
    C: { block_type: "COBBLESTONE" },
    P: { block_type: "OAK_PLANKS" },
    B: { block_type: "STONE_BRICKS" },
    c: { block_type: "CHISELED_STONE_BRICKS" },
    K: { block_type: "CLAY_BRICKS" },
    n: { block_type: "STONE_STAIRS", facing: "north" },
    s: { block_type: "STONE_STAIRS", facing: "south" },
    w: { block_type: "STONE_STAIRS", facing: "west" },
    e: { block_type: "STONE_STAIRS", facing: "east" },
    // The flight to the upper floor, climbed northwards
    u: { block_type: "OAK_STAIRS", facing: "south" },
    f: { block_type: "OAK_FENCE" },
    N: { block_type: "GLASS_WINDOW", facing: "north" },
    S: { block_type: "GLASS_WINDOW", facing: "south" },
    W: { block_type: "GLASS_WINDOW", facing: "west" },
    E: { block_type: "GLASS_WINDOW", facing: "east" },
    h: { block_type: "HERALDIC_BANNER", facing: "south" },
    A: { block_type: "SUIT_OF_ARMOR", facing: "south" },
    F: { block_type: "CAMPFIRE" },
    "#": { block_type: "OAK_TABLE" },
    ">": { block_type: "OAK_CHAIR", facing: "east" },
    "<": { block_type: "OAK_CHAIR", facing: "west" },
    v: { block_type: "OAK_CHAIR", facing: "south" },
    "^": { block_type: "OAK_CHAIR", facing: "north" },
    k: { block_type: "BOOKSHELF" },
    x: { block_type: "CHEST", facing: "south" },
    R: { block_type: "BARREL" },
    r: { block_type: "WOVEN_RUG" },
    l: { block_type: "LANTERN" },
    o: { block_type: "ROSE" },
  },
  layers: [
    // The floor: oak boards inside a cobblestone footing, the chimneys'
    // feet, the roses, the portico's floor and its steps between the pillars
    [
      EMPTY_ROW,
      ".CCCCCCCCCCCCC.",
      ".CPPPPPPPPPPPC.",
      ".CPPPPPPPPPPPC.",
      ".CPPPPPPPPPPPC.",
      "KCPPPPPPPPPPPCK",
      ".CPPPPPPPPPPPC.",
      ".CPPPPPPPPPPPC.",
      ".CPPPPPPPPPPPC.",
      ".CCCCCPPPCCCCC.",
      "..o.oCCCCCo.o..",
      ".....CCCCC.....",
      ".....BsssB.....",
    ],
    // The hall: the bookshelves and the armour, the hearth and its rug, the
    // long table and its chairs, the barrels under the stairs and the foot
    // of the flight, the runner in from the doorway, the portico's lanterns
    [
      EMPTY_ROW,
      ".BBBBBBBBBBBBB.",
      ".BkkA....AkRRB.",
      ".B.........RRB.",
      ".Br.vvvvv....B.",
      "KFr>#####<...BK",
      ".Br.^^^^^....B.",
      ".B.........uuB.",
      ".Bl...rrr....B.",
      ".BBBBB...BBBBB.",
      PILLARS,
      ".....l...l.....",
      PILLARS,
    ],
    // ...the windows, and the next stair
    [
      EMPTY_ROW,
      ".BBNBBNBNBBNBB.",
      ".B...........B.",
      ".W...........E.",
      ".B...........B.",
      "KB...........BK",
      ".B.........uuB.",
      ".W...........E.",
      ".B...........B.",
      ".BSBSB...BSBSB.",
      PILLARS,
      EMPTY_ROW,
      PILLARS,
    ],
    // ...their upper panes, the banners, and the next stair
    [
      EMPTY_ROW,
      ".BBNBBNBNBBNBB.",
      ".B..h..h..h..B.",
      ".W...........E.",
      ".B...........B.",
      "KB.........uuBK",
      ".B...........B.",
      ".W...........E.",
      ".B...........B.",
      ".BSBSB...BSBSB.",
      PILLARS,
      EMPTY_ROW,
      PILLARS,
    ],
    // ...the top course, carved over the doorway, and the next stair
    [
      EMPTY_ROW,
      ".BBBBBBBBBBBBB.",
      ".B...........B.",
      ".B...........B.",
      ".B.........uuB.",
      "KB...........BK",
      ".B...........B.",
      ".B...........B.",
      ".B...........B.",
      ".BBBBBBBBBBBBB.",
      ".....BcccB.....",
      EMPTY_ROW,
      PILLARS,
    ],
    // The upper floor on its carved string course, open over the flight,
    // the top stair in it; the balcony on its pillars
    [
      EMPTY_ROW,
      ".ccccccccccccc.",
      ".cPPPPPPPPPPPc.",
      ".cPPPPPPPPPuuc.",
      ".cPPPPPPPPP..c.",
      "KcPPPPPPPPP..cK",
      ".cPPPPPPPPP..c.",
      ".cPPPPPPPPP..c.",
      ".cPPPPPPPPP..c.",
      ".cccccPPPccccc.",
      ".....ccccc.....",
      ".....BBBBB.....",
      ".....BBBBB.....",
    ],
    // The council's room: its records, the desk and its chairs, the fences
    // round the stairwell, the way through the tower onto the balcony
    [
      EMPTY_ROW,
      ".BKKKKKKKKKKKB.",
      ".KkkkkkxR....K.",
      ".K...........K.",
      ".K..v.....f..K.",
      "KK..##....f..KK",
      ".K..^^....f..K.",
      ".K........f..K.",
      ".Kl.......f..K.",
      ".BKKKB...BKKKB.",
      ".....BK.KB.....",
      ".....f...f.....",
      ".....fffff.....",
    ],
    // ...the windows, and the banners hung between them in front
    [
      EMPTY_ROW,
      ".BKNKKNKNKKNKB.",
      ".K...........K.",
      ".W...........E.",
      ".K...........K.",
      "KK...........KK",
      ".K...........K.",
      ".W...........E.",
      ".K...........K.",
      ".BSKSB...BSKSB.",
      "...h.BK.KB.h...",
      EMPTY_ROW,
      EMPTY_ROW,
    ],
    // ...and the top course under the eaves
    [
      EMPTY_ROW,
      ".BKKKKKKKKKKKB.",
      ".K...........K.",
      ".K...........K.",
      ".K...........K.",
      "KK...........KK",
      ".K...........K.",
      ".K...........K.",
      ".K...........K.",
      ".BKKKB...BKKKB.",
      ".....BK.KB.....",
      EMPTY_ROW,
      EMPTY_ROW,
    ],
    ...TOWN_HALL_ROOF_LAYERS,
  ],
  // Over the middle of the hall, in line with its door
  origin: [7, 5],
};
