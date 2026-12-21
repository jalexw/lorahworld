import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { GRAVEYARD_MODEL } from "./graveyard-model";

/** A walled churchyard of old headstones (see `graveyard-model.ts`). */
export const GRAVEYARD_PREFAB = createVoxelPrefab({
  prefab_id: "graveyard",
  display_name: "Graveyard",
  description:
    "A small churchyard inside a low, mossy wall: rows of carved and weathered headstones with flowers and candles before some, a tall stone cross at the head of the path, and a dark pine in the corner. Lanterns burn on its gateposts. It stands on a cobblestone foundation wherever the ground falls away.",
  voxels: parseVoxelModel(GRAVEYARD_MODEL),
  foundation: "COBBLESTONE",
});

export default GRAVEYARD_PREFAB;
