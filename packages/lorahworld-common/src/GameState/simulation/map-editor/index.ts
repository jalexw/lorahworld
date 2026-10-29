// The map editor's side of the simulation (see `@/MapEditor`): its block
// edits, prefabs set down whole and strokes of the terrain brush.

export { resolveMapEditorPlaceBlock, resolveMapEditorBreakBlock } from "./map-editor-block-edits";
export { resolvePlacePrefab } from "./apply-place-prefab";
export { resolveEditTerrain } from "./apply-edit-terrain";
export { resolveMapEditorActor, type TMapEditorActor } from "./map-editor-actor";
export { MapEditRecorder } from "./map-edit-recorder";
export {
  chunksCoveringCells,
  areChunksGenerated,
  type IMapEditorSimulationOpts,
} from "./map-editor-opts";
export { reseatGroundCover } from "./ground-cover-reseating";
export { prefabGroundCellY } from "./prefab-ground";
