import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { BAKERY_MODEL } from "./bakery-model";

/** The town's bakery: a brick and plaster shop with a striped awning and a great oven (see `bakery-model.ts`). */
export const BAKERY_PREFAB = createVoxelPrefab({
  prefab_id: "bakery",
  display_name: "Bakery",
  description:
    "A baker's shop of clay brick and plaster under brown oak shingles, wide windows either side of its door, flower pots on the window boxes and an awning striped in cherry and birch over them. Inside a counter with a basket of loaves faces the door; behind it a great brick oven burns under its chimney, with pantry shelves, a dresser and barrels of flour along the wall. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(BAKERY_MODEL),
  foundation: "COBBLESTONE",
});

export default BAKERY_PREFAB;
