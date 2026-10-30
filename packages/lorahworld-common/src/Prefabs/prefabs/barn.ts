import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { BARN_MODEL } from "./barn-model";

/** A tall timber barn with great doors and fenced stalls (see `barn-model.ts`). */
export const BARN_PREFAB = createVoxelPrefab({
  prefab_id: "barn",
  display_name: "Barn",
  description:
    "A tall timber barn under a steep slate roof: great doors three blocks wide up a ramp of stone steps, a loft door over them, and inside four stalls fenced off along the walls, strewn with straw, past a chest and a workbench. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(BARN_MODEL),
  foundation: "COBBLESTONE",
});

export default BARN_PREFAB;
