import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { LOG_CABIN_MODEL } from "./log-cabin-model";

/** A one-room cabin of oak logs with a woodpile by the wall (see `log-cabin-model.ts`). */
export const LOG_CABIN_PREFAB = createVoxelPrefab({
  prefab_id: "log_cabin",
  display_name: "Log Cabin",
  description:
    "A woodcutter's cabin of whole oak logs under a steep slate roof: a door up a stone step, a window in every other wall, a woodpile stacked under the eaves, and inside a chest and a workbench over a woven rug, and a lantern by the door. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(LOG_CABIN_MODEL),
  foundation: "COBBLESTONE",
});

export default LOG_CABIN_PREFAB;
