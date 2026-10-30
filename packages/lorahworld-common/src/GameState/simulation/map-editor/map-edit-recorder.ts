// map-edit-recorder.ts
//
// One map edit (a prefab set down, a stroke of the terrain brush) made to a
// live game state and gathered as it goes into the single `mapEdited` log
// entry it is broadcast and persisted as (see `@/Blocks/BlockEditLogEntry`).
// A cell emptied and then built in again ends up placed, one built in and
// then emptied ends up broken, so each cell is reported once, as it stands.
// The world's unbreakable blocks (a rift and its arch) are never cleared or
// built over.

import {
  blockCellKey,
  type BlockCellKey,
  type BlockCellPosition,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import type { IMapEditedTerrain, TMapEditedLogEntry } from "@/Blocks/BlockEditLogEntry";
import { isBlockTypeUnbreakable } from "@/Blocks/BlockType";
import { getWorldBlock, removeWorldBlock, setWorldBlock } from "@/Blocks/WorldBlockData";
import type { TerrainDefinition } from "@/Terrain/Terrain";
import { noteChunkTerrainReplaced } from "@/Terrain/terrain-generation-journal";
import type { ILorahworldServerGameState } from "../../game-state-schema";

export class MapEditRecorder {
  private readonly broken = new Map<BlockCellKey, BlockCellPosition>();
  private readonly placed = new Map<BlockCellKey, WorldBlockDefinition>();
  private readonly terrain = new Map<string, IMapEditedTerrain>();

  public constructor(
    private readonly state: ILorahworldServerGameState,
    private readonly chunk_size: number,
  ) {}

  /** Whether a cell holds one of the world's own blocks, which no edit touches. */
  public isProtected(cell: BlockCellPosition): boolean {
    const block = getWorldBlock(this.state.blocks, cell);
    return block !== undefined && isBlockTypeUnbreakable(block.block_type);
  }

  /** Empty a cell; false if it was already empty or holds a protected block. */
  public clear(cell: BlockCellPosition): boolean {
    if (!getWorldBlock(this.state.blocks, cell) || this.isProtected(cell)) {
      return false;
    }
    removeWorldBlock(this.state.blocks, cell, this.chunk_size);
    const key: BlockCellKey = blockCellKey(...cell);
    this.placed.delete(key);
    this.broken.set(key, [cell[0], cell[1], cell[2]]);
    return true;
  }

  /** Put a block in its cell, whatever stood there; false over a protected block. */
  public place(block: WorldBlockDefinition): boolean {
    const cell: BlockCellPosition = block.position;
    if (this.isProtected(cell)) {
      return false;
    }
    setWorldBlock(this.state.blocks, block, this.chunk_size);
    const key: BlockCellKey = blockCellKey(...cell);
    this.broken.delete(key);
    this.placed.set(key, block);
    return true;
  }

  /** Swap one of a chunk's terrain tiles for its edited self (same id). */
  public replaceTerrain(
    chunk: readonly [chunk_x: number, chunk_y: number],
    previous: TerrainDefinition,
    next: TerrainDefinition,
  ): void {
    if (previous.id !== next.id) {
      throw new Error(`A replaced terrain tile keeps its id ('${previous.id}' → '${next.id}')`);
    }
    const terrains = this.state.terrain.terrains;
    terrains[next.id] = next;
    noteChunkTerrainReplaced(terrains, `(${chunk[0]},${chunk[1]})`, previous, next);
    this.terrain.set(next.id, { chunk: [chunk[0], chunk[1]], terrain: next });
  }

  public get placedCount(): number {
    return this.placed.size;
  }

  public get brokenCount(): number {
    return this.broken.size;
  }

  public get terrainCount(): number {
    return this.terrain.size;
  }

  /** The keys of every cell the edit emptied or built in. */
  public touchedCells(): Set<string> {
    return new Set<string>([...this.broken.keys(), ...this.placed.keys()]);
  }

  /** The edit as one log entry, or null if it changed nothing. */
  public entry(by_uid: string): TMapEditedLogEntry | null {
    if (this.placed.size === 0 && this.broken.size === 0 && this.terrain.size === 0) {
      return null;
    }
    return {
      kind: "mapEdited",
      broken: [...this.broken.values()],
      placed: [...this.placed.values()],
      terrain: [...this.terrain.values()],
      by_uid,
    };
  }
}
