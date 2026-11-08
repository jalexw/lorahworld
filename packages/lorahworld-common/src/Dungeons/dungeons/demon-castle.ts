// demon-castle.ts
//
// The Demon King's Castle: a castle dungeon, rolled afresh behind every
// rift (see castle/). It stands on an island in a cavern of glowing basalt,
// ringed by a moat too deep to climb out of but at its steps, reached over
// a drawbridge. Its demonstone curtain wall is the abandoned castles' kind:
// thick enough to walk on behind a battlemented parapet, the walk running
// all the way round — through its towers and over the gate — and stairs
// climbing to it from the courtyards. Hellhounds,
// skeletons, imps and goblins prowl the outer courtyards, evil wizards join
// them round the keep, dread knights keep every gate, and in the throne room
// the Demon King holds court before his throne. Unlike every other dungeon
// it does not have to be emptied: the way out opens the moment the king
// falls (its objective is `slay_bosses`). And unlike every other dungeon a
// random rift leads here only near a player who has already conquered
// every other one (`portal_unlock`, see `dungeon-unlocks.ts`).

import type { IDungeonTypeDefinition } from "../DungeonType";

export const DEMON_CASTLE: IDungeonTypeDefinition = {
  dungeon_type_id: "demon_castle",
  display_name: "The Demon King's Castle",
  description:
    "A towering demonstone castle on a moated island in a cavern of glowing basalt, never the same twice: cross the drawbridge, fight through courtyards of hellhounds, skeletons and imps past the dread knights at every gate — or climb to the battlements and walk the walls round them — and storm the keep. Only the Demon King himself, waiting before his throne, has to die for the way out to open.",
  terrain_generator_id: "demon_castle_v1",
  layout: {
    kind: "castle",
    castle_width: [37, 43],
    castle_depth: [44, 50],
    moat_width: [3, 4],
    moat_depth: 2,
    bank_width: 3,
    approach_depth: 6,
    wards: [2, 3],
    throne_room_width: [11, 15],
    throne_room_depth: [11, 15],
    // Tall enough for the walk's passage through them, with a roof over it
    tower_height: 11,
    keep_height: 10,
    rim_wall: { block_type: "FORGE_WALL", height: 12 },
    curtain_wall_thickness: 4,
    corner_tower_size: 5,
    flank_tower_size: 5,
    ramparts: {
      wall_walk_headroom: 4,
      gate_height: 4,
      battlement_block: "CASTLE_BATTLEMENT",
      stairs_block: "CASTLE_STAIRS",
    },
    ward_monsters: [5, 8],
    outer_ward_roster: [
      { mob_type_id: "hellhound", spawn_weight: 4 },
      { mob_type_id: "skeleton", spawn_weight: 3 },
      { mob_type_id: "imp", spawn_weight: 3 },
      { mob_type_id: "goblin", spawn_weight: 2 },
    ],
    inner_ward_roster: [
      { mob_type_id: "hellhound", spawn_weight: 3 },
      { mob_type_id: "imp", spawn_weight: 2 },
      { mob_type_id: "skeleton", spawn_weight: 2 },
      { mob_type_id: "evil_wizard", spawn_weight: 2 },
    ],
    gate_guard: "dread_knight",
    court_size: [4, 6],
    court_roster: [
      { mob_type_id: "dread_knight", spawn_weight: 3 },
      { mob_type_id: "evil_wizard", spawn_weight: 2 },
    ],
    boss: "demon_king",
  },
  objective: "slay_bosses",
  wall_height: 5,
  wall_block_type: "CASTLE_WALL",
  floor_terrain_type: "STONE",
  portal_weight: 1,
  // A rift here only opens near someone who has conquered every other dungeon
  portal_unlock: "all_others_cleared",
  hoard_loot: "demon_king_hoard",
};

export default DEMON_CASTLE;
