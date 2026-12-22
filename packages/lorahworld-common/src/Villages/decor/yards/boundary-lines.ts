// boundary-lines.ts
//
// Drawing the lines yards are bounded by. A line is a straight run of
// cells; what of it is laid is up to the ground: only a yard's (never a
// street, a footpath, the square), never beside a villager, never next to
// another line running the same way — neighbours share the one between
// them — and never a post or two on their own. Lines may cross and meet: that is
// what joins them up.

import type { BlockType } from "@/Blocks/BlockType";
import type { TVillageCell } from "../../VillageLayout";
import { villageCellKey, type TVillageCellKey } from "../../village-cells";
import type { IVillageDecorContext } from "../VillageDecor";

/** Which way a line runs. */
export type TBoundaryAxis = "x" | "z";

const AXIS_BIT = { x: 1, z: 2 } as const satisfies Record<TBoundaryAxis, number>;
/** A run shorter than this is no line, unless it joins one, or a lamp post. */
const SHORTEST_RUN = 3 as const satisfies number;
/** Two lines running the same way keep further apart than this, or are one. */
export const BOUNDARY_LINE_SPACING = 2 as const satisfies number;

export class BoundaryLines {
  /** Which ways the lines through each cell laid run. */
  private readonly runs = new Map<TVillageCellKey, number>();

  constructor(private readonly context: IVillageDecorContext) {}

  /** Whether a line running along an axis passes through a cell. */
  has(x: number, z: number, axis: TBoundaryAxis): boolean {
    return ((this.runs.get(villageCellKey(x, z)) ?? 0) & AXIS_BIT[axis]) !== 0;
  }

  private isBesideAnother(x: number, z: number, axis: TBoundaryAxis): boolean {
    for (let off = -BOUNDARY_LINE_SPACING; off <= BOUNDARY_LINE_SPACING; off++) {
      if (off !== 0 && (axis === "x" ? this.has(x, z + off, axis) : this.has(x + off, z, axis))) {
        return true;
      }
    }
    return false;
  }

  private mayTake(x: number, z: number, axis: TBoundaryAxis): boolean {
    const { usageAt, isFree, isNearVillager } = this.context;
    const use = usageAt(x, z);
    return (use === "unbuilt" || use === "pad") && isFree(x, z) && !isNearVillager(x, z) && !this.isBesideAnother(x, z, axis);
  }

  /** Lay a line through cells one after another; how many blocks it took. */
  lay(cells: readonly TVillageCell[], axis: TBoundaryAxis, block_type: BlockType): number {
    let laid = 0;
    let run: TVillageCell[] = [];
    let meets = false;
    const finish = (): void => {
      if (run.length >= SHORTEST_RUN || meets) {
        for (const [x, z] of run) {
          this.context.put({ block_type, x, z, dy: 0 });
          this.runs.set(villageCellKey(x, z), AXIS_BIT[axis]);
          laid++;
        }
      }
      run = [];
    };
    for (const [x, z] of cells) {
      const key = villageCellKey(x, z);
      const here = this.runs.get(key);
      if (here !== undefined) {
        // Meeting another line: from here on it runs this way too
        meets = true;
        finish();
        this.runs.set(key, here | AXIS_BIT[axis]);
      } else if (this.mayTake(x, z, axis)) {
        run.push([x, z]);
      } else {
        // A lamp post in the row is a post of it
        const is_post = this.context.usageAt(x, z) === "decor" && !this.isBesideAnother(x, z, axis);
        meets ||= is_post;
        finish();
        meets = is_post;
      }
    }
    finish();
    return laid;
  }
}
