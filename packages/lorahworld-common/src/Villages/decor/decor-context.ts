// decor-context.ts
//
// A decor pass's hands on a village, and the rules they keep. A block:
//
// - lies inside the village's bounds, in a cell nothing was laid in yet;
// - never stands in or above a building's claimed cells, nor on or above
//   reserved ground (where players appear, a villager's spot and the cell
//   before them, whatever an earlier pass reserved);
// - stands (below VILLAGE_OVERHEAD_CLEARANCE) on unbuilt ground, on the
//   level cell round a building, on the square's edge, or over what its own
//   pass stood there — on open ground (the square, a street, a trail, a
//   footpath) only where its pass says it `stands_on` that;
// - hangs (from VILLAGE_OVERHEAD_CLEARANCE up) over all that and over other
//   passes' decor — over open ground only when its pass `hangs_over` it.
//
// A cell a block stands in is `decor` from then on; one it hangs over keeps
// its use. The ground may be surfaced anywhere but under a building, or on
// the square, a street or a trail (which have their own surface) unless the
// pass `stands_on` it. Pure but for the draft it fills in.

import type { TerrainType } from "@/Terrain";
import type { TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import type { IVillagePlan } from "../VillageLayout";
import type { IVillageSpec } from "../VillageSpec";
import { villageDoorstep } from "../village-building";
import { villageCellKey, type TVillageCellKey, type TVillageCellUse, type VillageCellGrid } from "../village-cells";
import { isAtVillageRoadEdge, isBeforeVillageDoor, isNearVillager, nearestVillageRoad, villageLotRect } from "../village-queries";
import { rectContainsCell } from "../village-rect";
import type { IVillageDecorBlock, IVillageDecorContext, IVillageDecorPass, IVillageLaidDecorBlock } from "./VillageDecor";

/** How far above the ground a block must hang to be walked under: decor's `dy` at least. */
export const VILLAGE_OVERHEAD_CLEARANCE = 3 as const satisfies number;

/** The ground every pass may stand things on. */
export const villageFreeGround = ["unbuilt", "pad", "square_edge"] as const satisfies readonly TVillageCellUse[];

/** A village's decor as it is laid. */
export interface IVillageDecorDraft {
  readonly cells: VillageCellGrid;
  readonly surfaces: Map<TVillageCellKey, TerrainType>;
  /** The cells the plan surfaces itself: its square, its streets, its trails. */
  readonly own_ground: ReadonlySet<TVillageCellKey>;
  readonly blocks: IVillageLaidDecorBlock[];
  /** Every cell laid, as `<villageCellKey>:<dy>`. */
  readonly laid: Set<string>;
  /** The pass whose decor stands in a cell. */
  readonly standing: Map<TVillageCellKey, string>;
}

export function createVillageDecorContext(
  spec: IVillageSpec,
  plan: IVillagePlan,
  draft: IVillageDecorDraft,
  pass: IVillageDecorPass,
  random: TSeededRandom,
): IVillageDecorContext {
  const { cells, surfaces, own_ground, blocks, laid, standing } = draft;
  const open: readonly TVillageCellUse[] = pass.stands_on ?? [];
  const lots = [...plan.buildings, ...plan.plots];
  const isInside = (x: number, z: number): boolean =>
    Number.isInteger(x) && Number.isInteger(z) && rectContainsCell(plan.bounds, x, z);
  const mayStand = (x: number, z: number): boolean => {
    const use = cells.usageAt(x, z);
    return (
      (villageFreeGround as readonly TVillageCellUse[]).includes(use) ||
      open.includes(use) ||
      (use === "decor" && standing.get(villageCellKey(x, z)) === pass.pass_id)
    );
  };
  const mayHang = (x: number, z: number): boolean => {
    const use = cells.usageAt(x, z);
    return use !== "building" && use !== "reserved" && (use === "decor" || pass.hangs_over === true || mayStand(x, z));
  };
  const laidKey = ({ x, z, dy }: IVillageDecorBlock): string => `${villageCellKey(x, z)}:${dy}`;
  const accepts = (block: IVillageDecorBlock): boolean => {
    const { x, z, dy, rest_x = x, rest_z = z } = block;
    return (
      isInside(x, z) &&
      isInside(rest_x, rest_z) &&
      Number.isInteger(dy) &&
      dy >= 0 &&
      !laid.has(laidKey(block)) &&
      (dy < VILLAGE_OVERHEAD_CLEARANCE ? mayStand(x, z) : mayHang(x, z))
    );
  };
  const lay = (block: IVillageDecorBlock): void => {
    blocks.push({ ...block, pass_id: pass.pass_id });
    laid.add(laidKey(block));
    if (block.dy < VILLAGE_OVERHEAD_CLEARANCE) {
      cells.set(block.x, block.z, "decor");
      standing.set(villageCellKey(block.x, block.z), pass.pass_id);
    }
  };
  return {
    spec,
    plan,
    random,
    usageAt: (x, z) => cells.usageAt(x, z),
    isFree: (x, z) => accepts({ block_type: "DIRT", x, z, dy: 0 }),
    buildingAt: (x, z) => cells.buildingAt(x, z),
    doorstep: villageDoorstep,
    lotRect: villageLotRect,
    nearestRoad: (x, z) => nearestVillageRoad(plan, x, z),
    isAtRoadEdge: (x, z) => isAtVillageRoadEdge(plan, x, z),
    isBeforeDoor: (x, z, reach = 2) => lots.some((lot) => isBeforeVillageDoor(lot, x, z, reach)),
    isNearVillager: (x, z, reach = 1) => isNearVillager(plan, x, z, reach),
    put(block) {
      if (!accepts(block)) {
        return false;
      }
      lay(block);
      return true;
    },
    putAll(all) {
      if (!all.every(accepts) || new Set(all.map(laidKey)).size < all.length) {
        return false;
      }
      all.forEach(lay);
      return true;
    },
    surface(x, z, terrain_type) {
      const use = cells.usageAt(x, z);
      const key = villageCellKey(x, z);
      if (!isInside(x, z) || use === "building" || (own_ground.has(key) && !open.includes(use))) {
        return false;
      }
      surfaces.set(key, terrain_type);
      return true;
    },
    reserve(x, z) {
      if (!isInside(x, z) || !(villageFreeGround as readonly TVillageCellUse[]).includes(cells.usageAt(x, z))) {
        return false;
      }
      cells.set(x, z, "reserved");
      return true;
    },
  };
}
