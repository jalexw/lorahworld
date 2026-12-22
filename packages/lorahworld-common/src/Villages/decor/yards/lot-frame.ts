// lot-frame.ts
//
// A lot seen from its own front door, so a pass can say "two along from the
// door, in the row before it" whichever way the building is turned. `along`
// runs along its front with the door at 0; `out` runs out of it: 0 is the
// front row of the building's claimed cells, 1 the row the doorstep lies
// in, -depth the row just behind it. The frame turns with the prefab, so
// what is known of a prefab's walls holds at every turn. Pure.

import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import type { BlockFacing } from "@/Blocks/block-facing";
import type { IPrefabPlacementContext, PrefabId } from "@/Prefabs/PrefabType";
import { getPrefabDefinition } from "@/Prefabs/prefabs/registry";
import type { IVillageLot, TVillageCell } from "../../VillageLayout";
import { villageBuildingRect, villageDoorstep } from "../../village-building";

export interface IVillageLotFrame {
  readonly lot: IVillageLot;
  /** The building's claimed cells along its front, from its door: `from` .. `to`. */
  readonly from: number;
  readonly to: number;
  /** How many rows of cells the building claims, front to back. */
  readonly depth: number;
  /** The row beside the street (the doorstep's own, off the streets). */
  readonly street_row: number;
  cell(along: number, out: number): TVillageCell;
  /** The way a step along the front (-1 or 1) points. */
  facingAlong(step: number): BlockFacing;
  /** The way a step out of the front (1), or back from it (-1), points. */
  facingOut(step: number): BlockFacing;
}

function facingOf(dx: number, dz: number): BlockFacing {
  return dx > 0 ? "east" : dx < 0 ? "west" : dz > 0 ? "south" : "north";
}

export function villageLotFrame(lot: IVillageLot): IVillageLotFrame {
  const rect = villageBuildingRect(lot);
  const { x, z, dx, dz } = villageDoorstep(lot);
  // Along the front: east of a door facing south, and turned with it
  const [ax, az] = [dz, -dx];
  const ends = [(rect.min_x - x) * ax + (rect.min_z - z) * az, (rect.max_x - x) * ax + (rect.max_z - z) * az];
  return {
    lot,
    from: Math.min(...ends),
    to: Math.max(...ends),
    depth: dx !== 0 ? rect.max_x - rect.min_x + 1 : rect.max_z - rect.min_z + 1,
    street_row: lot.setback + 1,
    cell: (along, out) => [x + ax * along + dx * (out - 1), z + az * along + dz * (out - 1)],
    facingAlong: (step) => facingOf(ax * step, az * step),
    facingOut: (step) => facingOf(dx * step, dz * step),
  };
}

const walls = new Map<PrefabId, ReadonlySet<string>>();

/** Where a prefab has a plain wall from the ground to twice a body's height, as `<along>,<out>` in its lot's frame (cached). */
function prefabWalls(prefab_id: PrefabId): ReadonlySet<string> {
  let cells = walls.get(prefab_id);
  if (!cells) {
    const placement: IPrefabPlacementContext = { anchor: [0, 0, 0], rotation: 0, seed: 0 };
    const prefab = getPrefabDefinition(prefab_id);
    const front = prefab.bounds(placement).max[2];
    const counts = new Map<string, number>();
    for (const { block_type, position } of prefab.place(placement).blocks) {
      const { solid, shape } = getBlockTypeDefinition(block_type);
      if (solid && shape === "cube" && position[1] >= 0 && position[1] <= 2) {
        const key = `${position[0]},${position[2] - front}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    cells = new Set([...counts].filter(([, count]) => count === 3).map(([key]) => key));
    walls.set(prefab_id, cells);
  }
  return cells;
}

/** Whether a building has a plain wall — no window, no overhang — in one of its cells, in its lot's frame. */
export function isPlainWall({ lot }: IVillageLotFrame, along: number, out: number): boolean {
  return prefabWalls(lot.prefab_id).has(`${along},${out}`);
}
