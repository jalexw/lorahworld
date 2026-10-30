// MapEditor — the tools of the map editor game mode (see `@/GameModes`):
// its reach, the palette of blocks it places, and the terrain brush that
// raises, lowers, flattens and smooths smooth ground. The pre-made
// structures it sets down are `@/Prefabs`; what the server does with each
// tool is `GameState/simulation/map-editor/`.

export {
  MAP_EDITOR_REACH,
  blockEditReachForGameMode,
  isWithinMapEditorReach,
} from "./map-editor-reach";
export {
  MAP_EDITOR_PALETTE_BLOCK_TYPES,
  isMapEditorPlaceableBlockType,
} from "./map-editor-palette";
export {
  terrainBrushToolIds,
  isTerrainBrushToolId,
  createTerrainBrushToolIdSchema,
  TERRAIN_BRUSH_TOOLS,
  MIN_TERRAIN_BRUSH_RADIUS,
  MAX_TERRAIN_BRUSH_RADIUS,
  DEFAULT_TERRAIN_BRUSH_RADIUS,
  TERRAIN_BRUSH_STEP,
  TERRAIN_BRUSH_SMOOTHING,
} from "./terrain-brush/TerrainBrush";
export type {
  TerrainBrushToolId,
  ITerrainBrushToolDefinition,
  ITerrainBrushStroke,
} from "./terrain-brush/TerrainBrush";
export {
  brushStrokeHeights,
  terrainBrushFalloff,
  vertexKey,
  type TVertexKey,
  type TVertexHeightLookup,
} from "./terrain-brush/brush-stroke-heights";
export { applyTerrainStroke, type ITerrainStrokeResult } from "./terrain-brush/apply-terrain-stroke";
