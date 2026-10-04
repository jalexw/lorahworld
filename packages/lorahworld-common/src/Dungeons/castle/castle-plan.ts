// castle-plan.ts
//
// Rolls a castle's ground plan — every rectangle the rest of the build
// works from. From the outside in (north up, the gate facing south):
//
//   the cavern's rim → the bank → the moat → the curtain wall (towers at
//   its corners and along its flanks, the gatehouse in the middle of the
//   south wall) → the courtyards, from the gatehouse inward, each walled
//   off from the next by a cross wall with a gate of its own (the
//   innermost wraps round the keep) → the keep against the north wall,
//   its throne room inside.
//
// South of the moat lies the shore adventurers arrive on, facing the
// drawbridge. Pure: the same rolls always plan the same castle.

import { integerInRange, type TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { DungeonTile } from "../DungeonLayout";
import type { ICastleShapeSpec } from "./CastleLayoutSpec";
import { insetRect, type ITileRect } from "./castle-geometry";

/** How thick the curtain wall, the cross walls and the keep's walls are. */
export const CASTLE_WALL_THICKNESS = 2 as const satisfies number;
/** How wide every gate (and the keep's door, and the drawbridge) is. */
export const CASTLE_GATE_WIDTH = 3 as const satisfies number;
/** The fewest rows a courtyard south of the keep may have. */
export const MIN_CASTLE_WARD_DEPTH = 6 as const satisfies number;
/** The narrowest courtyard left on either side of the keep. */
export const MIN_CASTLE_KEEP_FLANK = 3 as const satisfies number;
/** How far an inner gate keeps from the courtyard's side walls (centre to wall). */
const INNER_GATE_MARGIN = 4 as const satisfies number;

export interface ICastleWardPlan {
  /** The band of the castle's interior it spans (the innermost includes the keep). */
  readonly rect: ITileRect;
  /** The centre column of the gate into it, in its south wall. */
  readonly gate_col: number;
}

export interface ICastlePlan {
  readonly width: number;
  readonly depth: number;
  readonly moat_width: number;
  /** How thick the curtain wall is (the spec's, or `CASTLE_WALL_THICKNESS`). */
  readonly curtain_thickness: number;
  /** The curtain wall's footprint, and the courtyards inside it. */
  readonly castle: ITileRect;
  readonly interior: ITileRect;
  /** The moat's outer edge (the castle stands in the middle of it). */
  readonly moat: ITileRect;
  /** The shore south of the moat. */
  readonly approach: ITileRect;
  /** The column the gatehouse, the drawbridge, the keep's door and the throne are centred on. */
  readonly gate_col: number;
  /** From the gatehouse inward. */
  readonly wards: readonly ICastleWardPlan[];
  /** The walls between consecutive courtyards, from the gatehouse inward. */
  readonly cross_walls: readonly ITileRect[];
  readonly keep: ITileRect;
  readonly throne_room: ITileRect;
  readonly throne: DungeonTile;
  /** Where the way out opens: before the throne. */
  readonly exit: DungeonTile;
  /** Where the boss stands: before the way out. */
  readonly boss: DungeonTile;
  readonly entry_centre: DungeonTile;
}

/** An odd size in the range (rounded down into it). */
function oddInRange(range: readonly [number, number], roll: number): number {
  const size: number = integerInRange(range, roll);
  return size % 2 === 1 ? size : Math.max(range[0] | 1, size - 1);
}

/** The largest odd number no bigger than `value`. */
function oddAtMost(value: number): number {
  return value % 2 === 1 ? value : value - 1;
}

/** Split `total` rows into `count` bands as evenly as possible, the first bands taking the spare rows. */
function splitRows(total: number, count: number): number[] {
  const base: number = Math.floor(total / count);
  return Array.from({ length: count }, (_, index) => base + (index < total % count ? 1 : 0));
}

/** An inner gate's column, on the other side of the castle from the last gate. */
function rollInnerGate(interior: ITileRect, previous: number, roll: number): number {
  const low: number = interior.col + INNER_GATE_MARGIN;
  const high: number = interior.col + interior.width - 1 - INNER_GATE_MARGIN;
  const centre: number = interior.col + Math.floor(interior.width / 2);
  return previous >= centre
    ? integerInRange([low, Math.max(low, centre - 2)], roll)
    : integerInRange([Math.min(high, centre + 2), high], roll);
}

export function planCastle(spec: ICastleShapeSpec, random: TSeededRandom): ICastlePlan {
  const T: number = CASTLE_WALL_THICKNESS;
  const curtain: number = spec.curtain_wall_thickness ?? CASTLE_WALL_THICKNESS;
  const castle_width: number = oddInRange(spec.castle_width, random());
  const castle_depth: number = integerInRange(spec.castle_depth, random());
  const moat_width: number = integerInRange(spec.moat_width, random());
  const bank: number = spec.bank_width;
  const width: number = 2 + 2 * bank + 2 * moat_width + castle_width;
  const depth: number = 2 + bank + 2 * moat_width + castle_depth + spec.approach_depth;
  const castle: ITileRect = {
    col: 1 + bank + moat_width,
    row: 1 + bank + moat_width,
    width: castle_width,
    depth: castle_depth,
  };
  const interior: ITileRect = insetRect(castle, curtain);
  const gate_col: number = castle.col + Math.floor(castle_width / 2);

  // The keep, centred on the gate's column against the north wall, with
  // room for a courtyard down either flank
  const throne_width: number = Math.min(
    oddInRange(spec.throne_room_width, random()),
    oddAtMost(interior.width - 2 * T - 2 * MIN_CASTLE_KEEP_FLANK),
  );
  const throne_depth: number = integerInRange(spec.throne_room_depth, random());
  const keep: ITileRect = {
    col: gate_col - Math.floor(throne_width / 2) - T,
    row: interior.row,
    width: throne_width + 2 * T,
    depth: throne_depth + 2 * T,
  };
  const throne_room: ITileRect = insetRect(keep, T);

  // The courtyards: bands of the rows south of the keep, the innermost
  // reaching up round the keep's flanks
  const south_rows: number = interior.row + interior.depth - (keep.row + keep.depth);
  if (south_rows < MIN_CASTLE_WARD_DEPTH) {
    throw new Error(`A castle ${castle_depth} deep has no room for a courtyard before its keep`);
  }
  let ward_count: number = integerInRange(spec.wards, random());
  while (ward_count > 1 && (south_rows - (ward_count - 1) * T) / ward_count < MIN_CASTLE_WARD_DEPTH) {
    ward_count -= 1;
  }
  const band_depths: number[] = splitRows(south_rows - (ward_count - 1) * T, ward_count);
  const wards: ICastleWardPlan[] = [];
  const cross_walls: ITileRect[] = [];
  let bottom: number = interior.row + interior.depth - 1;
  for (let index = 0; index < ward_count; index++) {
    const innermost: boolean = index === ward_count - 1;
    const top: number = innermost ? interior.row : bottom - band_depths[index]! + 1;
    const ward_gate: number =
      index === 0 ? gate_col : rollInnerGate(interior, wards[index - 1]!.gate_col, random());
    wards.push({
      rect: { col: interior.col, row: top, width: interior.width, depth: bottom - top + 1 },
      gate_col: ward_gate,
    });
    if (!innermost) {
      cross_walls.push({ col: interior.col, row: top - T, width: interior.width, depth: T });
      bottom = top - T - 1;
    }
  }

  const approach: ITileRect = {
    col: 1,
    row: castle.row + castle.depth + moat_width,
    width: width - 2,
    depth: spec.approach_depth,
  };
  const throne: DungeonTile = [gate_col, throne_room.row];
  const exit: DungeonTile = [gate_col - 1, throne_room.row + 3];
  return {
    width,
    depth,
    moat_width,
    curtain_thickness: curtain,
    castle,
    interior,
    moat: {
      col: castle.col - moat_width,
      row: castle.row - moat_width,
      width: castle.width + 2 * moat_width,
      depth: castle.depth + 2 * moat_width,
    },
    approach,
    gate_col,
    wards,
    cross_walls,
    keep,
    throne_room,
    throne,
    exit,
    boss: [gate_col, exit[1] + 2],
    entry_centre: [gate_col, approach.row + Math.ceil(spec.approach_depth / 2)],
  };
}
