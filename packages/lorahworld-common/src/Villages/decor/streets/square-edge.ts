// square-edge.ts
//
// What lines the edge of a village's square where no stall stands: raised
// flower beds between clipped hedges, and benches between them, all looking
// in. Each piece is a row of cells drawn as a string, one letter a cell.

import type { BlockFacing } from "@/Blocks/block-facing";
import type { IVillageDecorBlock, IVillageDecorContext } from "../VillageDecor";
import type { IVillageStreetscape } from "./VillageStreetscape";
import { shuffled } from "../shuffled";
import { isBeforeStall } from "./stall-fronts";

/** `h` a hedge, `l` a hedge with a lantern on it, `f` a raised bed in flower, `b` half a bench. */
const PIECES = ["hfffh", "lfffh", "hbbh", "fbbf", "lbbh", "hffh"] as const satisfies readonly string[];
const LONGEST_PIECE = Math.max(...PIECES.map(({ length }) => length));

const SIDES = [
  { axis: "x", side: "min_z", facing: "south" },
  { axis: "x", side: "max_z", facing: "north" },
  { axis: "z", side: "min_x", facing: "east" },
  { axis: "z", side: "max_x", facing: "west" },
] as const satisfies readonly { axis: "x" | "z"; side: string; facing: BlockFacing }[];

export function lineSquareEdge(context: IVillageDecorContext, { square_pieces }: IVillageStreetscape): void {
  const { plan, random, usageAt, isNearVillager, isBeforeDoor, putAll } = context;
  const { square } = plan;
  const { flowers, hedge, streets: { bench } } = plan.style.palette;
  const { bed_soil } = plan.flora.grounds;
  /** The block or two of a piece's letter in a cell, at the level of the piece's first. */
  const drawn = (letter: string, x: number, z: number, facing: BlockFacing, rest: { rest_x: number; rest_z: number }): IVillageDecorBlock[] => {
    const at = { x, z, ...rest };
    if (letter === "b") {
      return [{ ...at, block_type: bench, dy: 0, facing }];
    }
    if (letter === "f") {
      const flower = flowers[Math.floor(random() * flowers.length)]!;
      return [{ ...at, block_type: bed_soil, dy: 0 }, { ...at, block_type: flower, dy: 1 }];
    }
    const clipped: IVillageDecorBlock = { ...at, block_type: hedge, dy: 0 };
    return letter === "l" ? [clipped, { ...at, block_type: "LANTERN", dy: 1 }] : [clipped];
  };
  const spots = SIDES.flatMap((side) => {
    const [from, to] = side.axis === "x" ? [square.min_x, square.max_x] : [square.min_z, square.max_z];
    return Array.from({ length: to - from - 1 }, (_, i) => ({ ...side, along: from + 1 + i }));
  });
  let set = 0;
  for (const { axis, side, facing, along } of shuffled(spots, random)) {
    if (set >= square_pieces) {
      return;
    }
    const at = (i: number): [number, number] => (axis === "x" ? [along + i, square[side]] : [square[side], along + i]);
    const takesPiece = (i: number): boolean => {
      const [x, z] = at(i);
      return usageAt(x, z) === "square_edge" && !isNearVillager(x, z) && !isBeforeDoor(x, z, 1) && !isBeforeStall(plan, x, z);
    };
    let room = 0;
    while (room < LONGEST_PIECE && takesPiece(room)) {
      room++;
    }
    // Pieces and lamp posts keep a cell between them
    if (usageAt(...at(-1)) === "decor") {
      continue;
    }
    const piece = shuffled(PIECES, random).find(({ length }) => length <= room && usageAt(...at(length)) !== "decor");
    if (!piece) {
      continue;
    }
    const [rest_x, rest_z] = at(0);
    if (putAll([...piece].flatMap((letter, i) => drawn(letter, ...at(i), facing, { rest_x, rest_z })))) {
      set++;
    }
  }
}
