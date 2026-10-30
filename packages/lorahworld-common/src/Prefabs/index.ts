// Prefabs — the pre-made structures the map editor sets down whole (the
// village's houses, barn, well, watchtower, pen and field, and the world
// generator's camps, totems and castles as blocks alone): the registry, how a prefab is turned and propped up, and the
// layered pictures voxel prefabs are drawn as.

export {
  prefabIds,
  isPrefabId,
  createPrefabIdSchema,
  PREFAB_ROTATIONS,
  MAX_PREFAB_FOUNDATION_DEPTH,
} from "./PrefabType";
export type {
  PrefabId,
  PrefabRotation,
  IPrefabDefinition,
  IPrefabPlacementContext,
  IPrefabPlacement,
  IPrefabBounds,
} from "./PrefabType";
export { normalizePrefabRotation, rotatePrefabOffset } from "./prefab-rotation";
export { parseVoxelModel } from "./voxel-model";
export type { IPrefabVoxel, IVoxelModelSpec, IVoxelModelLegendEntry } from "./voxel-model";
export { createVoxelPrefab, type IVoxelPrefabSpec } from "./voxel-prefab";
export { PREFABS, getPrefabDefinition, listPrefabDefinitions } from "./prefabs/registry";
export { COTTAGE_PREFAB } from "./prefabs/cottage";
export { COTTAGE_MODEL } from "./prefabs/cottage-model";
export { LOG_CABIN_PREFAB } from "./prefabs/log-cabin";
export { STONE_HOUSE_PREFAB } from "./prefabs/stone-house";
export { BARN_PREFAB } from "./prefabs/barn";
export { WATER_WELL_PREFAB } from "./prefabs/water-well";
export { WATCHTOWER_PREFAB } from "./prefabs/watchtower";
export { ANIMAL_PEN_PREFAB } from "./prefabs/animal-pen";
export { WHEAT_FIELD_PREFAB } from "./prefabs/wheat-field";
export { WHEAT_FIELD_GROWTH_STAGE } from "./prefabs/wheat-field-model";
export { GOBLIN_CAMP_PREFAB, WIZARD_TOTEM_PREFAB } from "./prefabs/structure-prefabs";
export { ABANDONED_CASTLE_PREFAB } from "./prefabs/abandoned-castle";
