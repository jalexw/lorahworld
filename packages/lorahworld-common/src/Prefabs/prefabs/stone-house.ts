import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { STONE_HOUSE_MODEL } from "./stone-house-model";

/** A two-storey house of stone below and timber above (see `stone-house-model.ts`). */
export const STONE_HOUSE_PREFAB = createVoxelPrefab({
  prefab_id: "stone_house",
  display_name: "Stone House",
  description:
    "A two-storey house: cobblestone below with brick quoins, timber-framed oak above, under a long slate roof. A hearth with its chimney, a workbench and a chest downstairs; a railed flight of stairs up to a bedroom with a chest, an alchemy table and a bookshelf. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(STONE_HOUSE_MODEL),
  foundation: "COBBLESTONE",
});

export default STONE_HOUSE_PREFAB;
