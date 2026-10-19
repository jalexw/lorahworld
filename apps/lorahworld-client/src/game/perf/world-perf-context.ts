// world-perf-context.ts
//
// Snapshot context about how much world the client holds: loaded chunks,
// terrain pieces, blocks, and the live entities each drawn by its own React
// subtree. Frame costs scale with these, so a report is read against them.

import useTerrainStore from "@/stores/useTerrainStore";
import useBlocksStore from "@/stores/useBlocksStore";
import { countBlocks } from "@/stores/block-chunks";
import useMobsStore from "@/stores/useMobsStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";
import useProjectilesStore from "@/stores/useProjectilesStore";
import useDroppedItemsStore from "@/stores/useDroppedItemsStore";
import useRenderDistanceStore from "@/stores/useRenderDistanceStore";
import useGameServerConfigStore from "@/hooks/useGameServerConfigStore";
import { effectiveRenderDistance } from "@/lib/RenderDistance";

export interface IWorldPerfContext {
  render_distance: number;
  loaded_chunks: number;
  terrain_pieces: number;
  blocks: number;
  pending_block_edits: number;
  players: number;
  mobs: number;
  projectiles: number;
  dropped_items: number;
}

function sizeOf(record: object | undefined | null): number {
  return record ? Object.keys(record).length : 0;
}

export function worldPerfContext(): IWorldPerfContext {
  const terrain = useTerrainStore.getState();
  const blocks = useBlocksStore.getState();
  return {
    render_distance: effectiveRenderDistance(
      useRenderDistanceStore.getState().renderDistance,
      useGameServerConfigStore.getState().gameConfig?.client_max_render_distance,
    ),
    loaded_chunks: sizeOf(terrain.loaded_chunks),
    terrain_pieces: sizeOf(terrain.terrain_map),
    blocks: countBlocks(blocks.block_chunks),
    pending_block_edits: sizeOf(blocks.pending_edits),
    players: sizeOf(usePlayerMovementsStore.getState().player_positions),
    mobs: sizeOf(useMobsStore.getState().mobs),
    projectiles: sizeOf(useProjectilesStore.getState().projectiles),
    dropped_items: sizeOf(useDroppedItemsStore.getState().dropped_items),
  };
}
