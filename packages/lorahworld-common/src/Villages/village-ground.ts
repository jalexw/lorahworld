// village-ground.ts
//
// What a village does to the ground it stands on, cell by cell: its
// footprint (kept free of trees and boulders, levelled), the ground it
// keeps bare of grass and flowers (its square, streets and paths, its
// buildings and a cell round them, its decor — the rest of it may grow
// wildflowers between the houses), and what its ground is made of where
// it is not grass: gravel in the square, dirt along the streets, whatever
// its decor lays. Each a lookup in the layout: the terrain generator asks
// cell by cell. Pure.

import type { TerrainType } from "@/Terrain";
import type { IVillageSite, IVillageStructureDefinition } from "@/Structures/StructureType";
import { villageCellKey } from "./village-cells";
import { villagePlanLayout, villageSiteFootprint } from "./village-site";
import { rectContainsCell } from "./village-rect";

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
  return (
    villagePlanLayout(definition, site).surfaces.get(villageCellKey(x - site.centre_x, z - site.centre_z)) ?? null
  );
}

/** Whether nothing may grow at a world cell of a village (no grass, no flower). */
export function isCellKeptBareByVillage(
  definition: IVillageStructureDefinition,
  site: IVillageSite,
  x: number,
  z: number,
): boolean {
  const { cells, surfaces } = villagePlanLayout(definition, site);
  const lx = x - site.centre_x;
  const lz = z - site.centre_z;
  return cells.useAt(lx, lz) !== "unbuilt" || surfaces.has(villageCellKey(lx, lz));
}
