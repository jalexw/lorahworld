import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { TOWNHOUSE_MODEL } from "./townhouse-model";

/** The town's townhouse: a tall, narrow timber-framed house for a street of them (see `townhouse-model.ts`). */
export const TOWNHOUSE_PREFAB = createVoxelPrefab({
  prefab_id: "townhouse",
  display_name: "Townhouse",
  description:
    "A tall, narrow house for a busy street, only five blocks wide so its neighbours can stand hard by: whitewashed plaster between oak timbers, its upper storey jutting out over the step, a slate gable to the street and a brick chimney behind. Inside a hearth, a pantry shelf and a table for two, and a flight of oak stairs up to a bedroom with a bed, a bookshelf and a chest under its wide window. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(TOWNHOUSE_MODEL),
  foundation: "COBBLESTONE",
});

export default TOWNHOUSE_PREFAB;
