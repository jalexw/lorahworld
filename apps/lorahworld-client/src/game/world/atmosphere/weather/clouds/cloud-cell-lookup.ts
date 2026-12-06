// cloud-cell-lookup.ts
//
// The cloud field read on the CPU, the way the cloud shader reads it
// (`cloud-glsl.ts`): whether the cell of the drifting cloud layer over a
// point of the world is clouded at a given cover. For things that need to
// know what the clouds hide without drawing them — the sun's lens flare
// goes out as a cloud passes in front of the sun. Pure.

import { isCloudCell } from "@/game/world/textures/cloud-cells";
import type { IPixelImage } from "@/game/world/textures/pixel-textures";
import type { ICloudDrift } from "./cloud-drift";
import { CLOUD_CELL_SIZE, MIN_CLOUD_COVER, wrapToCloudField } from "./cloud-layer";

/**
 * Whether the cloud cell over world (x, z) is clouded, the layer having
 * drifted by `drift` and covering a share `cover` of the sky. `field` is
 * the cloud field (`getCloudField()`): rank in red, row z, column x.
 */
export function isCloudCellClouded(
  field: IPixelImage,
  drift: Readonly<ICloudDrift>,
  cover: number,
  x: number,
  z: number,
): boolean {
  if (!(cover >= MIN_CLOUD_COVER)) {
    return false;
  }
  return isCloudCell(
    field,
    wrapToCloudField(x - drift.x) / CLOUD_CELL_SIZE,
    wrapToCloudField(z - drift.z) / CLOUD_CELL_SIZE,
    cover,
  );
}
