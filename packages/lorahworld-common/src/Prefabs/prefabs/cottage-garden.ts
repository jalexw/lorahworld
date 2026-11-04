import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { COTTAGE_GARDEN_MODEL } from "./cottage-garden-model";

/** A picket-fenced garden set for tea and a picnic (see `cottage-garden-model.ts`). */
export const COTTAGE_GARDEN_PREFAB = createVoxelPrefab({
  prefab_id: "cottage_garden",
  display_name: "Cottage Garden",
  description:
    "A garden inside a white picket fence, in under a rose arch: roses and lavender along the fence, a tea table set for two with a lantern beside it, a gingham picnic blanket with a picnic basket and candles, and daisies by the gate. Its fence stands on dirt wherever the ground falls away.",
  voxels: parseVoxelModel(COTTAGE_GARDEN_MODEL),
  foundation: "DIRT",
});

export default COTTAGE_GARDEN_PREFAB;
