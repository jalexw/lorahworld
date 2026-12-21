import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { VEGETABLE_GARDEN_MODEL } from "./vegetable-garden-model";

/** A picket-fenced kitchen garden with a scarecrow (see `vegetable-garden-model.ts`). */
export const VEGETABLE_GARDEN_PREFAB = createVoxelPrefab({
  prefab_id: "vegetable_garden",
  display_name: "Vegetable Garden",
  description:
    "A kitchen garden inside a white picket fence: beds of wheat at every stage from sprout to ripe and a patch of pumpkins, paths between them, sunflowers along the back, a water barrel, and a scarecrow with a hay bale body and a pumpkin for a head. The crops are real, and grow on. Its fence stands on dirt wherever the ground falls away.",
  voxels: parseVoxelModel(VEGETABLE_GARDEN_MODEL),
  foundation: "DIRT",
});

export default VEGETABLE_GARDEN_PREFAB;
