import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { GAZEBO_MODEL } from "./gazebo-model";

/** An open garden pavilion under a thatch roof (see `gazebo-model.ts`). */
export const GAZEBO_PREFAB = createVoxelPrefab({
  prefab_id: "gazebo",
  display_name: "Gazebo",
  description:
    "An open, eight-sided garden pavilion: a floor of pale birch boards a step up, oak stairs rising to it on all four sides between slender oak posts, a thatch roof stepping in to a point, and in the middle a tea table set for tea with four chairs drawn up to it and a lantern in each corner. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(GAZEBO_MODEL),
  foundation: "COBBLESTONE",
});

export default GAZEBO_PREFAB;
