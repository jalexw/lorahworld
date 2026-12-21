// village-cells.ts
//
// What each cell of a village is used for — open ground, a building, the
// level cell round one, decor, kept clear — and which building stands in
// it: a grid over the village's bounds, so a question about a cell is one
// lookup however large the village. Pure.

import type { IVillagePlan, TVillageCell } from "./VillageLayout";
import type { IVillageSpec } from "./VillageSpec";
import { villageBuildingRect, villageFrontDirection, yawStep, type IVillageBuilding } from "./village-building";
import { growRect, rectContainsCell, type IVillageRect } from "./village-rect";

/**
 * - `unbuilt`: the land's own ground (and anywhere outside the village);
 * - `pad`: the level cell round a building or a plot;
 * - `square_edge`: the outer cells of the square, but for those before a street's mouth or a footpath;
 * - `square`: the rest of it, its open middle;
 * - `road`, `lane`, `trail`: the streets, and the tracks past their ends;
 * - `path`: the footpath from a door to its street;
 * - `building`: a building's, a stall's or the centrepiece's claimed cells;
 * - `reserved`: kept clear of everything — where players appear, a villager's spot and the cell before them;
 * - `decor`: something a decor pass stood there.
 */
export const villageCellUses = [
  "unbuilt",
  "pad",
  "square_edge",
  "square",
  "road",
  "lane",
  "trail",
  "path",
  "building",
  "reserved",
  "decor",
] as const;
export type TVillageCellUse = (typeof villageCellUses)[number];

/** A cell of a layout as one number, for maps and sets of them. */
export type TVillageCellKey = number;

const KEY_SPAN = 2048 as const satisfies number;

export function villageCellKey(x: number, z: number): TVillageCellKey {
  return (x + KEY_SPAN / 2) * KEY_SPAN + (z + KEY_SPAN / 2);
}

export function villageCellOfKey(key: TVillageCellKey): TVillageCell {
  return [Math.floor(key / KEY_SPAN) - KEY_SPAN / 2, (key % KEY_SPAN) - KEY_SPAN / 2];
}

/** What a village's cells are used for, to read. */
export interface IVillageCells {
  readonly bounds: IVillageRect;
  usageAt(x: number, z: number): TVillageCellUse;
  /** The building, plot, stall or centrepiece whose claimed cells hold this one. */
  buildingAt(x: number, z: number): IVillageBuilding | null;
}

/** ...and to fill in as a village is laid out. */
export class VillageCellGrid implements IVillageCells {
  private readonly width: number;
  private readonly uses: Uint8Array;
  /** One more than the index in `structures` of the building at a cell; 0 for none. */
  private readonly owners: Uint16Array;

  constructor(
    readonly bounds: IVillageRect,
    private readonly structures: readonly IVillageBuilding[],
  ) {
    this.width = bounds.max_x - bounds.min_x + 1;
    const size = this.width * (bounds.max_z - bounds.min_z + 1);
    this.uses = new Uint8Array(size);
    this.owners = new Uint16Array(size);
    structures.forEach((building, index) => {
      this.fill(villageBuildingRect(building), "building");
      this.eachCell(villageBuildingRect(building), (cell) => {
        this.owners[cell] = index + 1;
      });
    });
  }

  private eachCell(rect: IVillageRect, visit: (index: number) => void): void {
    const { bounds, width } = this;
    for (let z = Math.max(rect.min_z, bounds.min_z); z <= Math.min(rect.max_z, bounds.max_z); z++) {
      for (let x = Math.max(rect.min_x, bounds.min_x); x <= Math.min(rect.max_x, bounds.max_x); x++) {
        visit((z - bounds.min_z) * width + x - bounds.min_x);
      }
    }
  }

  private indexOf(x: number, z: number): number {
    return rectContainsCell(this.bounds, x, z)
      ? (z - this.bounds.min_z) * this.width + x - this.bounds.min_x
      : -1;
  }

  usageAt(x: number, z: number): TVillageCellUse {
    return villageCellUses[this.uses[this.indexOf(x, z)] ?? 0]!;
  }

  buildingAt(x: number, z: number): IVillageBuilding | null {
    return this.structures[(this.owners[this.indexOf(x, z)] ?? 0) - 1] ?? null;
  }

  /** Give a cell a use (outside the bounds, nothing happens). */
  set(x: number, z: number, use: TVillageCellUse): void {
    const index = this.indexOf(x, z);
    if (index >= 0) {
      this.uses[index] = villageCellUses.indexOf(use);
    }
  }

  /** Give every cell of a rect a use — only those now used for `over`, when given. */
  fill(rect: IVillageRect, use: TVillageCellUse, over?: TVillageCellUse): void {
    const code = villageCellUses.indexOf(use);
    const over_code = over === undefined ? -1 : villageCellUses.indexOf(over);
    this.eachCell(rect, (index) => {
      if (over_code < 0 || this.uses[index] === over_code) {
        this.uses[index] = code;
      }
    });
  }
}

/** The cells of a planned village, before any decor. */
export function villagePlanCells(spec: IVillageSpec, plan: IVillagePlan): VillageCellGrid {
  const lots = [...plan.buildings, ...plan.plots];
  const cells = new VillageCellGrid(plan.bounds, [plan.centrepiece, ...plan.stalls, ...lots]);
  cells.fill(plan.square, "square_edge", "unbuilt");
  cells.fill(growRect(plan.square, -1), "square", "square_edge");
  for (const road of plan.roads) {
    const use = road.kind === "main" ? "road" : "lane";
    cells.fill(road.rect, use, "unbuilt");
    if (road.kind === "main") {
      cells.fill(growRect(road.rect, 1), "square", "square_edge");
    }
  }
  for (const [x, z] of plan.trails.flatMap((trail) => [...trail.cells, ...trail.patches])) {
    cells.set(x, z, "trail");
  }
  for (const lot of lots) {
    for (const [x, z] of lot.path) {
      cells.set(x, z, "path");
    }
    const last = lot.path[lot.path.length - 1];
    if (last) {
      cells.fill(growRect({ min_x: last[0], max_x: last[0], min_z: last[1], max_z: last[1] }, 1), "square", "square_edge");
    }
  }
  for (const lot of lots) {
    cells.fill(growRect(villageBuildingRect(lot), 1), "pad", "unbuilt");
  }
  for (const resident of plan.residents) {
    const [dx, dz] = yawStep(resident.facing_yaw);
    cells.set(resident.x, resident.z, "reserved");
    if (cells.usageAt(resident.x + dx, resident.z + dz) !== "building") {
      cells.set(resident.x + dx, resident.z + dz, "reserved");
    }
  }
  if (spec.keep_clear) {
    cells.fill(spec.keep_clear, "reserved");
  }
  return cells;
}
