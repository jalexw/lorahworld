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
// The ground follows the land its site sketched (`village-ground-sketch.ts`):
// each pad flat at a level of its own (`village-elevation-levels.ts`), the
// land between them bent to meet them (`village-elevation-field.ts`). A
// site with no sketch is level at its `floor_y` everywhere.

import type { IVillageSite, IVillageStructureDefinition } from "@/Structures/StructureType";
import { villageBuildingRect, type IVillageBuilding } from "./village-building";
import { villageHeightGrid, type IVillageHeightGrid } from "./village-elevation-field";
import { levelVillagePads } from "./village-elevation-levels";
import { villageSketchHeightAt, type IVillageGroundSketch } from "./village-ground-sketch";
import { villageLayoutPads } from "./village-pads";
import type { IVillageRect } from "./village-rect";
import { villagePlanLayout, villageSiteReach } from "./village-site";

export interface IVillageElevation {
  /**
   * The ground's height at a point (x, z) of the layout — any real
   * coordinates; cell (x, z) spans the vertices x .. x + 1, z .. z + 1.
   * Beyond the village's footprint, the height at its nearest edge.
   */
  heightAt(x: number, z: number): number;
  /**
   * The lattice cell y a block standing on the ground of cell (x, z) rests
   * in: the cell holding the lowest of its ground, or the one above where
   * that ground comes within `VILLAGE_RESTING_LIFT` of it.
   */
  cellY(x: number, z: number): number;
  /** The cell y a building's ground layer rests in: the level of the ground made flat for it. */
  buildingY(building: IVillageBuilding): number;
}

/**
 * How far a block may stand clear of the lowest corner of its cell. On a
 * slope a block rests in the cell holding its column's lowest ground, as
 * anything planted in the wilds does — but ground a hair under a whole
 * level would bury a fence or a hedge to its top, a gap in every line that
 * crosses a slope. A quarter of a block under one corner is not seen; a
 * fence gone into the hill is.
 */
export const VILLAGE_RESTING_LIFT = 0.25 as const satisfies number;

function levelElevation(floor_y: number): IVillageElevation {
  return { heightAt: () => floor_y, cellY: () => floor_y, buildingY: () => floor_y };
}

/** The ground a grid of heights describes: bilinear between its vertices, as on a tile. */
function gridElevation({ min_x, min_z, columns, rows, heights }: IVillageHeightGrid): IVillageElevation {
  const heightAt = (x: number, z: number): number => {
    const fx = Math.min(Math.max(x - min_x, 0), columns - 1);
    const fz = Math.min(Math.max(z - min_z, 0), rows - 1);
    const i = Math.min(Math.floor(fx), columns - 2);
    const j = Math.min(Math.floor(fz), rows - 2);
    const tx = fx - i;
    const tz = fz - j;
    const index = j * columns + i;
    const north = heights[index]! + (heights[index + 1]! - heights[index]!) * tx;
    const south = heights[index + columns]! + (heights[index + columns + 1]! - heights[index + columns]!) * tx;
    return north + (south - north) * tz;
  };
  const cellY = (x: number, z: number): number =>
    Math.floor(
      Math.min(heightAt(x, z), heightAt(x + 1, z), heightAt(x, z + 1), heightAt(x + 1, z + 1)) + VILLAGE_RESTING_LIFT,
    );
  return {
    heightAt,
    cellY,
    buildingY(building: IVillageBuilding): number {
      // Level under the whole of a building on a pad; the lowest of it under any other
      const rect = villageBuildingRect(building);
      let lowest = Number.POSITIVE_INFINITY;
      for (let z = rect.min_z; z <= rect.max_z; z++) {
        for (let x = rect.min_x; x <= rect.max_x; x++) {
          lowest = Math.min(lowest, cellY(x, z));
        }
      }
      return lowest;
    },
  };
}

function shapeElevation(
  definition: IVillageStructureDefinition,
  site: IVillageSite,
  sketch: IVillageGroundSketch,
): IVillageElevation {
  const layout = villagePlanLayout(definition, site);
  const landAt = (x: number, z: number): number =>
    villageSketchHeightAt(sketch, site.centre_x + x, site.centre_z + z);
  const pads = levelVillagePads(villageLayoutPads(layout), site.floor_y, landAt);
  // Over all of its footprint: the land's own sketch wherever the layout builds nothing
  const reach = villageSiteReach(definition, site);
  const footprint: IVillageRect = { min_x: -reach, min_z: -reach, max_x: reach, max_z: reach };
  return gridElevation(villageHeightGrid(footprint, pads, landAt));
}

/** Each planned village's ground, for as long as its plan is held. */
const elevations = new WeakMap<
  IVillageSite,
  { readonly definition: IVillageStructureDefinition; readonly elevation: IVillageElevation }
>();

/** The ground of a planned village (cached with its site). */
export function villageElevation(
  definition: IVillageStructureDefinition,
  site: IVillageSite,
): IVillageElevation {
  if (!site.ground) {
    return levelElevation(site.floor_y);
  }
  const cached = elevations.get(site);
  if (cached?.definition === definition) {
    return cached.elevation;
  }
  const elevation = shapeElevation(definition, site, site.ground);
  elevations.set(site, { definition, elevation });
  return elevation;
}
