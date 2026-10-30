// voxel-model.ts
//
// A pre-made structure drawn as it would be built: one picture per layer,
// bottom up, each a row of characters per line of cells from north to
// south, west to east along each row, every character a block from the
// model's legend ('.' and ' ' leave the cell empty). Much easier to read —
// and to change — than a list of offsets. `parseVoxelModel` turns the
// pictures into the voxels of `voxel-prefab.ts`. Pure.

import type { BlockType } from "@/Blocks/BlockType";
import type { BlockFacing } from "@/Blocks/block-facing";

/** One block of a voxel prefab, at an offset from its anchor. */
export interface IPrefabVoxel {
  /** `dx` east, `dy` up from the ground layer (0), `dz` south. */
  readonly offset: readonly [dx: number, dy: number, dz: number];
  readonly block_type: BlockType;
  /** The side an orientable block's front is on, before the prefab is turned. */
  readonly facing?: BlockFacing;
  /** The stage a growing block (a crop) is set down at; 0 when omitted. */
  readonly growth_stage?: number;
}

export interface IVoxelModelLegendEntry {
  readonly block_type: BlockType;
  readonly facing?: BlockFacing;
  readonly growth_stage?: number;
}

export interface IVoxelModelSpec {
  readonly legend: Readonly<Record<string, IVoxelModelLegendEntry>>;
  /** Bottom up — the first is the ground layer; every layer as many rows of as many cells. */
  readonly layers: readonly (readonly string[])[];
  /** The [column, row] over the anchor; the middle of the layers when omitted. */
  readonly origin?: readonly [col: number, row: number];
}

const EMPTY_CELLS: ReadonlySet<string> = new Set([".", " "]);

/** The voxels a model draws, relative to its anchor. Throws for a ragged model or an unknown character. */
export function parseVoxelModel(spec: IVoxelModelSpec): IPrefabVoxel[] {
  const rows: number = spec.layers[0]?.length ?? 0;
  const cols: number = spec.layers[0]?.[0]?.length ?? 0;
  const [origin_col, origin_row] = spec.origin ?? [Math.floor(cols / 2), Math.floor(rows / 2)];
  const voxels: IPrefabVoxel[] = [];
  spec.layers.forEach((layer, dy): void => {
    if (layer.length !== rows) {
      throw new Error(`Voxel model layer ${dy} has ${layer.length} rows, expected ${rows}`);
    }
    layer.forEach((line, row): void => {
      if (line.length !== cols) {
        throw new Error(`Voxel model layer ${dy} row ${row} has ${line.length} cells, expected ${cols}`);
      }
      [...line].forEach((char, col): void => {
        if (EMPTY_CELLS.has(char)) {
          return;
        }
        const entry: IVoxelModelLegendEntry | undefined = spec.legend[char];
        if (!entry) {
          throw new Error(`Voxel model character '${char}' is not in its legend`);
        }
        voxels.push({
          offset: [col - origin_col, dy, row - origin_row],
          block_type: entry.block_type,
          ...(entry.facing ? { facing: entry.facing } : {}),
          ...(entry.growth_stage !== undefined ? { growth_stage: entry.growth_stage } : {}),
        });
      });
    });
  });
  return voxels;
}
