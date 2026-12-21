// village-elevation.ts
//
// The ground a village stands on, as the village itself shapes it — in
// layout coordinates (cells from its centre, like everything in
// `village-layout.ts`): the height of its ground anywhere, the lattice
// cell a block standing on a cell rests in, and the level each building's
// ground layer is laid at. Its blocks (`village-blocks.ts`), its people
// (`village-residents.ts`) and the generator's levelling all read the
// ground from here, so they agree. Pure in the definition and the site.
//
// For now a village's ground is level at its site's `floor_y` everywhere.

import type { IVillageSite, IVillageStructureDefinition } from "@/Structures/StructureType";
import type { IVillageBuilding } from "./village-building";

export interface IVillageElevation {
  /**
   * The ground's height at a point (x, z) of the layout — any real
   * coordinates; cell (x, z) spans the vertices x .. x + 1, z .. z + 1.
   */
  heightAt(x: number, z: number): number;
  /** The lattice cell y a block standing on the ground of cell (x, z) rests in. */
  cellY(x: number, z: number): number;
  /** The cell y a building's ground layer rests in: the level of the ground made flat for it. */
  buildingY(building: IVillageBuilding): number;
}

/** The ground of a planned village. */
export function villageElevation(
  _definition: IVillageStructureDefinition,
  site: IVillageSite,
): IVillageElevation {
  const floor_y: number = site.floor_y;
  return {
    heightAt: () => floor_y,
    cellY: () => floor_y,
    buildingY: () => floor_y,
  };
}
