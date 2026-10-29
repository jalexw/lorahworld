import { create } from "zustand";
import type { BlockType } from "@lorahworld/common/Blocks";
import {
  normalizePrefabRotation,
  type PrefabId,
  type PrefabRotation,
} from "@lorahworld/common/Prefabs";
import {
  DEFAULT_TERRAIN_BRUSH_RADIUS,
  MAX_TERRAIN_BRUSH_RADIUS,
  MIN_TERRAIN_BRUSH_RADIUS,
  type TerrainBrushToolId,
} from "@lorahworld/common/MapEditor";

/** What the map editor's hands do: place and break blocks, set prefabs down, or sculpt the ground. */
export const MAP_EDITOR_TOOLS = ["blocks", "prefabs", "terrain"] as const satisfies readonly string[];

export type MapEditorTool = (typeof MAP_EDITOR_TOOLS)[number];

/** A fresh seed for a rolled prefab (a castle): any 32-bit number. */
export function randomPrefabSeed(random: () => number = Math.random): number {
  return Math.floor(random() * 0x1_0000_0000) >>> 0;
}

/**
 * The map editor's state on this client (see `game/map-editor/`): whether
 * its panel is open — `open` and `lastStateModification`, so the panel is
 * one of the menu dialogs (`menu-dialogs.ts`) — and what its tools are set
 * to: the tool in hand, the palette's block, the prefab (its rotation and,
 * for a castle, its seed) and the terrain brush with its radius. The server
 * is never told any of it until a click asks for an edit.
 */
export interface IMapEditorStore {
  open: boolean;
  lastStateModification: number;
  tool: MapEditorTool;
  block_type: BlockType;
  prefab_id: PrefabId;
  rotation: PrefabRotation;
  seed: number;
  brush: TerrainBrushToolId;
  radius: number;
  setOpen: (open: boolean) => void;
  togglePanel: () => void;
  selectTool: (tool: MapEditorTool) => void;
  /** Pick a block from the palette (or the world) — the blocks tool in hand. */
  selectBlock: (block_type: BlockType) => void;
  /** Pick a prefab — the prefab tool in hand. */
  selectPrefab: (prefab_id: PrefabId) => void;
  /** Turn the prefab a quarter turn clockwise (or back, with -1). */
  rotate: (direction?: 1 | -1) => void;
  /** Roll another seed (a castle comes out another castle). */
  reroll: () => void;
  /** Pick a terrain brush — the terrain tool in hand. */
  selectBrush: (brush: TerrainBrushToolId) => void;
  /** Change the brush's radius, kept within its bounds. */
  setRadius: (radius: number) => void;
}

export function clampBrushRadius(radius: number): number {
  return Math.min(MAX_TERRAIN_BRUSH_RADIUS, Math.max(MIN_TERRAIN_BRUSH_RADIUS, Math.round(radius)));
}

const useMapEditorStore = create<IMapEditorStore>((set) => ({
  open: false,
  lastStateModification: Date.now(),
  tool: "blocks",
  block_type: "OAK_PLANKS",
  prefab_id: "cottage",
  rotation: 0,
  seed: randomPrefabSeed(),
  brush: "raise",
  radius: DEFAULT_TERRAIN_BRUSH_RADIUS,
  setOpen: (open) => set({ open, lastStateModification: Date.now() }),
  togglePanel: () => set((state) => ({ open: !state.open, lastStateModification: Date.now() })),
  selectTool: (tool) => set({ tool }),
  selectBlock: (block_type) => set({ block_type, tool: "blocks" }),
  selectPrefab: (prefab_id) => set({ prefab_id, tool: "prefabs" }),
  rotate: (direction = 1) =>
    set((state) => ({ rotation: normalizePrefabRotation(state.rotation + direction) })),
  reroll: () => set({ seed: randomPrefabSeed() }),
  selectBrush: (brush) => set({ brush, tool: "terrain" }),
  setRadius: (radius) => set({ radius: clampBrushRadius(radius) }),
}));

export default useMapEditorStore;
