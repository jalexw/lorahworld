import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { TAVERN_MODEL } from "./tavern-model";

/** The village's tavern: a long thatched hall with a bar of barrels (see `tavern-model.ts`). */
export const TAVERN_PREFAB = createVoxelPrefab({
  prefab_id: "tavern",
  display_name: "Tavern",
  description:
    "The village's biggest house: a long hall of pine and timber framing on oak posts under a great thatch, glazed windows all round. Inside a big hearth under its brick chimney, two long oak tables and a small one with chairs drawn up, and a bar of barrels with a workbench, a chest and more barrels behind it; hay bales and barrels by the door. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(TAVERN_MODEL),
  foundation: "COBBLESTONE",
});

export default TAVERN_PREFAB;
