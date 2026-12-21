import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { VILLAGE_GREEN_MODEL } from "./village-green-model";

/** A little park under one great shade tree (see `village-green-model.ts`). */
export const VILLAGE_GREEN_PREFAB = createVoxelPrefab({
  prefab_id: "village_green",
  display_name: "Village Green",
  description:
    "A little park under one great spreading oak: benches facing its trunk, a gingham blanket and a picnic basket in the shade, flower beds in the corners and a lantern post either side of the way in. It stands on dirt wherever the ground falls away.",
  voxels: parseVoxelModel(VILLAGE_GREEN_MODEL),
  foundation: "DIRT",
});

export default VILLAGE_GREEN_PREFAB;
