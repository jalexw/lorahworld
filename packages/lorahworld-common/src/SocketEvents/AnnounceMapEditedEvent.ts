// AnnounceMapEditedEvent.ts
//
// A map edit (see `@/MapEditor`): many cells and tiles changed at once — a
// prefab set down, a stroke of the terrain brush — announced to the whole
// world as one event. As it travels it is packed: the placed blocks and the
// replaced terrain tiles ride a terrainLoaded-style payload (see
// `@/Terrain`'s `packed-terrain-payload`), its chunk list naming each
// tile's chunk, and the emptied cells an Int32 array, so a castle's
// thousands of blocks go as binary attachments rather than JSON.
// `unpackMapEditedEvent` gives back exactly the event packed.

import type { z as zod } from "zod";
import { createWorldIdSchema, type WorldId } from "@/WorldDefinition";
import {
  createBlockCellPositionSchema,
  createWorldBlockDefinitionSchema,
  type BlockCellPosition,
} from "@/Blocks/Block";
import { createTerrainDefinitionSchema } from "@/Terrain/Terrain";
import {
  binaryAsInt32Array,
  packTerrainPayload,
  packedTerrainPayloadTransferables,
  unpackTerrainPayload,
  type IPackedTerrainPayload,
  type TBinaryData,
  type TPackedTerrainPayloadArrays,
} from "@/Terrain/packed-terrain-payload";

export function createAnnounceMapEditedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("mapEdited"),
      world: createWorldIdSchema(z),
      /** The map editor who made the edit. */
      by_uid: z.string().uuid(),
      /** Cells emptied. */
      broken: createBlockCellPositionSchema(z).array(),
      /** Blocks laid, each replacing whatever stood in its cell. */
      placed: createWorldBlockDefinitionSchema(z).array(),
      /** Terrain tiles replaced (same ids, new heights)... */
      terrain: createTerrainDefinitionSchema(z).array(),
      /** ...and the chunk each belongs to, by index. */
      terrain_chunks: z.tuple([z.number().int(), z.number().int()]).array(),
      server_tick: z.number().nonnegative().int(),
      server_timestamp: z.number().nonnegative(),
    })
    .strict();
}

export type AnnounceMapEditedEvent = zod.infer<ReturnType<typeof createAnnounceMapEditedEventSchema>>;

export interface IPackedMapEditedEvent<TBinary extends TBinaryData = TBinaryData> {
  type: "mapEditedPacked";
  world: WorldId;
  by_uid: string;
  /** The placed blocks and the replaced tiles (its chunk list: each tile's chunk). */
  edits: IPackedTerrainPayload<TBinary>;
  /** The emptied cells, x, y, z (Int32). */
  broken: TBinary;
  server_tick: number;
  server_timestamp: number;
}

/** A packed event as packed in process: its binary sections typed arrays over buffers of their own. */
export type TPackedMapEditedEventArrays = Omit<IPackedMapEditedEvent, "edits" | "broken"> & {
  edits: TPackedTerrainPayloadArrays;
  broken: Int32Array<ArrayBuffer>;
};

export function packMapEditedEvent(event: AnnounceMapEditedEvent): TPackedMapEditedEventArrays {
  const broken = new Int32Array(event.broken.length * 3);
  event.broken.forEach((cell, i): void => {
    broken.set(cell, 3 * i);
  });
  return {
    type: "mapEditedPacked",
    world: event.world,
    by_uid: event.by_uid,
    edits: packTerrainPayload({
      type: "onLoadTerrain",
      terrain: event.terrain,
      blocks: event.placed,
      chunks: event.terrain_chunks,
    }),
    broken,
    server_tick: event.server_tick,
    server_timestamp: event.server_timestamp,
  };
}

/** The buffers to transfer (not copy) when posting a freshly packed event to another thread. */
export function packedMapEditedEventTransferables(event: TPackedMapEditedEventArrays): ArrayBuffer[] {
  return [...packedTerrainPayloadTransferables(event.edits), event.broken.buffer];
}

export function unpackMapEditedEvent(packed: IPackedMapEditedEvent): AnnounceMapEditedEvent {
  const edits = unpackTerrainPayload(packed.edits);
  const cells: Int32Array = binaryAsInt32Array(packed.broken);
  const broken: BlockCellPosition[] = [];
  for (let i = 0; i + 2 < cells.length; i += 3) {
    broken.push([cells[i]!, cells[i + 1]!, cells[i + 2]!]);
  }
  return {
    type: "mapEdited",
    world: packed.world,
    by_uid: packed.by_uid,
    broken,
    placed: [...(edits.blocks ?? [])],
    terrain: [...edits.terrain],
    terrain_chunks: (edits.chunks ?? []).map(([x, y]): [number, number] => [x, y]),
    server_tick: packed.server_tick,
    server_timestamp: packed.server_timestamp,
  };
}
