import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { BLACKSMITH_MODEL } from "./blacksmith-model";

/** The town's blacksmith: a cobblestone workshop with an open forge under one long roof (see `blacksmith-model.ts`). */
export const BLACKSMITH_PREFAB = createVoxelPrefab({
  prefab_id: "blacksmith",
  display_name: "Blacksmith",
  description:
    "A smithy: a cobblestone workshop timber-framed above, and down its side, under one long slope of slate on oak posts, the forge — a fire raised in a stone hearth under a tall brick chimney, an anvil block, a workbench and a barrel, open to the street, with a trough of water outside. In the workshop weapon racks, a suit of armour, barrels and a chest. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(BLACKSMITH_MODEL),
  foundation: "COBBLESTONE",
});

export default BLACKSMITH_PREFAB;
