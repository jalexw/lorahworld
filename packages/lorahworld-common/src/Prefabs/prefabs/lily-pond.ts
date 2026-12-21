import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { LILY_POND_MODEL } from "./lily-pond-model";

/** An ornamental pond with a jetty and benches (see `lily-pond-model.ts`). */
export const LILY_POND_PREFAB = createVoxelPrefab({
  prefab_id: "lily_pond",
  display_name: "Lily Pond",
  description:
    "A garden pond of still water inside a winding rim of cobblestone and mossy stone, lilies in flower on it and ferns and bluebells thick round it, with a step up to a little plank jetty and benches looking over the water by lantern light. It stands on a cobblestone foundation wherever the ground falls away.",
  voxels: parseVoxelModel(LILY_POND_MODEL),
  foundation: "COBBLESTONE",
});

export default LILY_POND_PREFAB;
