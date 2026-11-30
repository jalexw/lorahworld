// village-ground.ts
//
// What a village does to the ground it stands on, cell by cell: its
// footprint (kept free of trees and boulders, levelled), the ground it
// keeps bare of grass and flowers (its square, its roads, its buildings
// and a cell round them, its lamp posts — the rest of it may grow
// wildflowers between the houses), and what its ground is made of where
// it is not grass: gravel in the square, dirt along the roads. Pure.

import type { TerrainType } from "@/Terrain";
import type { IVillageSite, IVillageStructureDefinition } from "@/Structures/StructureType";
import { villageBuildingRect } from "./village-building";
import { villagePlanLayout, villageSiteFootprint } from "./village-site";
import { growRect, rectContainsCell } from "./village-rect";

export function isCellInVillageFootprint(
  definition: IVillageStructureDefinition,
  site: IVillageSite,
  x: number,
  z: number,
): boolean {
  return rectContainsCell(villageSiteFootprint(definition, site), x, z);
}

/** What the village's ground is made of at a world cell, where it is not the land's own. */
export function villageSurfaceAt(
  definition: IVillageStructureDefinition,
  site: IVillageSite,
  x: number,
  z: number,
): TerrainType | null {
  const layout = villagePlanLayout(definition, site);
  const lx = x - site.centre_x;
  const lz = z - site.centre_z;
  if (rectContainsCell(layout.square, lx, lz)) {
    return "GRAVEL";
  }
  return layout.roads.some((road) => rectContainsCell(road.rect, lx, lz)) ? "DIRT" : null;
}

/** Whether nothing may grow at a world cell of a village (no grass, no flower). */
export function isCellKeptBareByVillage(
  definition: IVillageStructureDefinition,
  site: IVillageSite,
  x: number,
  z: number,
): boolean {
  const layout = villagePlanLayout(definition, site);
  const lx = x - site.centre_x;
  const lz = z - site.centre_z;
  return (
    villageSurfaceAt(definition, site, x, z) !== null ||
    [layout.centrepiece, ...layout.stalls, ...layout.buildings].some((building) =>
      rectContainsCell(growRect(villageBuildingRect(building), 1), lx, lz),
    ) ||
    layout.lamp_posts.some(([px, pz]) => px === lx && pz === lz)
  );
}
