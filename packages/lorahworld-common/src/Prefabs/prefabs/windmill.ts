import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { WINDMILL_MODEL } from "./windmill-model";

/** A tall windmill with four lattice sails (see `windmill-model.ts`). */
export const WINDMILL_PREFAB = createVoxelPrefab({
  prefab_id: "windmill",
  display_name: "Windmill",
  description:
    "A tall square windmill to grind the village's wheat: cobblestone below, whitewashed plaster and timber framing above, under a thatched cap, with four great sails of timber-framed cloth on oak lattice arms turning about a log hub high on its front. Inside the door, barrels and a chest of flour, a hay bale and a workbench. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(WINDMILL_MODEL),
  foundation: "COBBLESTONE",
});

export default WINDMILL_PREFAB;
