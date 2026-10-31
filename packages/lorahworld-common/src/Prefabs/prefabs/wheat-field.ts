import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { WHEAT_FIELD_MODEL } from "./wheat-field-model";

/** A fenced field of ripe wheat with a scarecrow (see `wheat-field-model.ts`). */
export const WHEAT_FIELD_PREFAB = createVoxelPrefab({
  prefab_id: "wheat_field",
  display_name: "Wheat Field",
  description:
    "Two plots of ripe wheat either side of a path, fenced round in oak, with a pumpkin-headed scarecrow keeping watch. The wheat is real: harvest it with a right click and it is replanted to grow again. Its fence stands on dirt wherever the ground falls away.",
  voxels: parseVoxelModel(WHEAT_FIELD_MODEL),
  foundation: "DIRT",
});

export default WHEAT_FIELD_PREFAB;
