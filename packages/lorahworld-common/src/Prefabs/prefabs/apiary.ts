import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { APIARY_MODEL } from "./apiary-model";

/** A fenced bee garden of hives among flowers (see `apiary-model.ts`). */
export const APIARY_PREFAB = createVoxelPrefab({
  prefab_id: "apiary",
  display_name: "Apiary",
  description:
    "A bee garden fenced in oak, planted thick with lavender, sunflowers, daisies, cornflowers and poppies round three bee hives on log stumps — the flowers fill them with honey all the faster — and a barrel for the honey with a lantern on it. In at the gate on its south side. Its fence stands on dirt wherever the ground falls away.",
  voxels: parseVoxelModel(APIARY_MODEL),
  foundation: "DIRT",
});

export default APIARY_PREFAB;
