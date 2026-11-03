import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { BRICK_HOUSE_MODEL } from "./brick-house-model";

/** A two-storey townhouse of red clay brick (see `brick-house-model.ts`). */
export const BRICK_HOUSE_PREFAB = createVoxelPrefab({
  prefab_id: "brick_house",
  display_name: "Brick House",
  description:
    "A tall townhouse of red clay brick with stone quoins, its gable to the street under a slate roof, glazed windows on both floors. Downstairs a hearth under its chimney, an oak table and chairs, a workbench and barrels; a railed flight of oak stairs up to a study with bookshelves, a rug, a lantern and a chest. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(BRICK_HOUSE_MODEL),
  foundation: "COBBLESTONE",
});

export default BRICK_HOUSE_PREFAB;
