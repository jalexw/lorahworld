import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { ANIMAL_PEN_MODEL } from "./animal-pen-model";

/** A fenced paddock with a water trough and a shelter (see `animal-pen-model.ts`). */
export const ANIMAL_PEN_PREFAB = createVoxelPrefab({
  prefab_id: "animal_pen",
  display_name: "Animal Pen",
  description:
    "A grassy paddock fenced all round in oak — no sheep or deer steps over it, though you can hop it — with a trough of still water and a lean-to shelter in one corner. Its fence stands on dirt wherever the ground falls away.",
  voxels: parseVoxelModel(ANIMAL_PEN_MODEL),
  foundation: "DIRT",
});

export default ANIMAL_PEN_PREFAB;
