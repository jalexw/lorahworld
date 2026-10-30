// map-edit-application.ts
//
// What of a map edit (a `mapEdited` event: a prefab set down, a stroke of
// the terrain brush) this client applies: the cells and tiles in the
// chunks it holds — a chunk it does not hold brings the edit with it when
// it streams in — and the chunks whose blocks must be drawn afresh because
// the ground under them moved (the ground cover's lift). Pure.

import type { BlockCellPosition, WorldBlockDefinition } from "@lorahworld/common/Blocks";
import type { AnnounceMapEditedEvent } from "@lorahworld/common/SocketEvents";
import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import { blockChunkIdOfCell } from "@/stores/block-chunks";

export interface IMapEditApplication {
  broken: BlockCellPosition[];
  placed: WorldBlockDefinition[];
  terrain: TerrainDefinition[];
  /** The chunks whose terrain changed: their blocks' ground lift is re-derived. */
  reshaped_chunks: string[];
}

export function planMapEditApplication(
  event: Pick<AnnounceMapEditedEvent, "broken" | "placed" | "terrain" | "terrain_chunks">,
  isChunkLoaded: (chunk_id: string) => boolean,
): IMapEditApplication {
  return {
    broken: event.broken.filter(([x, , z]) => isChunkLoaded(blockChunkIdOfCell(x, z))),
    placed: event.placed.filter(({ position: [x, , z] }) => isChunkLoaded(blockChunkIdOfCell(x, z))),
    terrain: [...event.terrain],
    reshaped_chunks: [
      ...new Set(event.terrain_chunks.map(([x, y]) => `(${x},${y})`).filter(isChunkLoaded)),
    ],
  };
}
