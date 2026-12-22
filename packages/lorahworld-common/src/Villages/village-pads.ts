// village-pads.ts
//
// The ground a village needs level: its square, and under each thing it
// builds, on a street or a farm plot (its own cells and a cell round them) — what
// `village-elevation.ts` makes flat, each pad at one level, whatever the
// land does between them. Pure in the layout.

import { villageBuildingRect, type IVillageBuilding } from "./village-building";
import type { IVillageLayout } from "./village-layout";
import { growRect, type IVillageRect } from "./village-rect";

/** How far past a building's own cells its level ground reaches. */
export const VILLAGE_PAD_MARGIN = 1 as const satisfies number;

export interface IVillagePad {
  /** The cells that must be level (in cells from the village's centre). */
  readonly rect: IVillageRect;
  /** The building standing on it; none for the square. */
  readonly building?: IVillageBuilding;
}

/** Every pad of a layout: the square first (it holds the centrepiece and the stalls), then each building's, then each farm plot's. */
export function villageLayoutPads(layout: IVillageLayout): IVillagePad[] {
  return [
    { rect: layout.square },
    ...[...layout.buildings, ...layout.plots].map((building) => ({
      rect: growRect(villageBuildingRect(building), VILLAGE_PAD_MARGIN),
      building,
    })),
  ];
}
