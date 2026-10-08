// CastleLayoutSpec.ts
//
// A castle dungeon, rolled afresh behind every rift from the dungeon
// world's seed: a walled castle on an island in a cavern, ringed by a moat
// and reached over a drawbridge. Inside the gatehouse lie two or three
// courtyards (wards), each walled off from the next and entered by a gate
// of its own, and at the back of the innermost the keep, whose throne room
// holds the throne, its court and the boss. See `castle-dungeon-layout.ts`
// for how one is rolled.
//
// The architecture alone — the castle's size, its courtyards, its keep and
// how tall it all stands — is `ICastleShapeSpec`, which the abandoned
// castles of the overworld (`@/Structures`) roll from too: the same plan and
// walls, on open ground instead of in a cavern.

import type { MobTypeId } from "@/Combat/MobType";
import type { IDungeonRosterEntry } from "../DungeonType";
import type { IDungeonWallColumn } from "../dungeon-layout-features";
import type { ICastleRampartsSpec } from "./castle-ramparts";

/** A castle's architecture: what `planCastle` and `buildCastleWalls` roll from. */
export interface ICastleShapeSpec {
  /** The castle's outer wall footprint, walls included (inclusive ranges; the width is rolled odd). */
  readonly castle_width: readonly [min: number, max: number];
  readonly castle_depth: readonly [min: number, max: number];
  /** How wide the moat round the castle is (inclusive range). */
  readonly moat_width: readonly [min: number, max: number];
  /** How many height levels the moat's water lies below its banks (at least 2). */
  readonly moat_depth: number;
  /** The bank between the moat and the cavern's rim, on the sides and behind the castle. */
  readonly bank_width: number;
  /** The shore in front of the castle where adventurers arrive. */
  readonly approach_depth: number;
  /** How many courtyards lie between the gatehouse and the keep (inclusive range). */
  readonly wards: readonly [min: number, max: number];
  /** The throne room inside the keep, walls excluded (inclusive ranges; the width is rolled odd). */
  readonly throne_room_width: readonly [min: number, max: number];
  readonly throne_room_depth: readonly [min: number, max: number];
  /** How tall the towers and the keep stand (the curtain walls are the dungeon's `wall_height`). */
  readonly tower_height: number;
  readonly keep_height: number;
  /** The rock round the map's rim (a cavern's), or null for none (open ground). */
  readonly rim_wall: IDungeonWallColumn | null;
  /**
   * How thick the curtain wall is (default `CASTLE_WALL_THICKNESS`, 2: a
   * merlon row and a one-tile walk); a thicker wall carries a wider walk.
   * The cross walls and the keep keep the default.
   */
  readonly curtain_wall_thickness?: number;
  /** The corner towers' footprint (default 4) and the flank and gatehouse towers' (default 3). */
  readonly corner_tower_size?: number;
  readonly flank_tower_size?: number;
}

export interface ICastleDungeonLayoutSpec extends ICastleShapeSpec {
  readonly kind: "castle";
  /** The cavern's rock round the map's rim. */
  readonly rim_wall: IDungeonWallColumn;
  /** How many monsters prowl each courtyard (inclusive range). */
  readonly ward_monsters: readonly [min: number, max: number];
  /** What the courtyards nearer the gate are stocked from... */
  readonly outer_ward_roster: readonly IDungeonRosterEntry[];
  /** ...and the innermost one, round the keep. */
  readonly inner_ward_roster: readonly IDungeonRosterEntry[];
  /** The pair posted at every gate and at the keep's door. */
  readonly gate_guard: MobTypeId;
  /** The throne room's court: how many, and what they are rolled from. */
  readonly court_size: readonly [min: number, max: number];
  readonly court_roster: readonly IDungeonRosterEntry[];
  /** The monster before the throne — the castle's boss. */
  readonly boss: MobTypeId;
  /**
   * The wall walk round the top of the curtain wall (whose thickness is
   * `curtain_wall_thickness`): its headroom through the towers, the gate's
   * height under the lintel carrying it, and the blocks of its battlements
   * and stairs (see `castle-ramparts.ts`).
   */
  readonly ramparts: ICastleRampartsSpec;
}
