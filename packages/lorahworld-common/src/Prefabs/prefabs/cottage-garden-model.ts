// cottage-garden-model.ts
//
// The cottage garden, layer by layer (see `../voxel-model.ts`): a garden
// seven blocks square inside a white picket fence, entered through a rose
// arch in the middle of its south side — two rose trellises facing out
// either side of the gap and a third across their tops, three blocks up so
// a player walks under it. Roses and lavender grow along the north fence;
// a tea table set for tea stands with a chair either side of it and a
// lantern before it, a gingham picnic blanket is spread two by two with a
// picnic basket beside it and candles at its corner, and daisies grow by
// the gate. Columns run west to east, rows north to south.

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "......." as const;

/** A layer with only the arch's trellises in it, either side of the gate (or across it). */
function archLayer(cells: string): string[] {
  return [EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, EMPTY_ROW, cells];
}

export const COTTAGE_GARDEN_MODEL: IVoxelModelSpec = {
  legend: {
    f: { block_type: "WHITE_PICKET_FENCE" },
    t: { block_type: "ROSE_TRELLIS", facing: "south" },
    o: { block_type: "ROSE" },
    a: { block_type: "LAVENDER" },
    d: { block_type: "DAISY" },
    T: { block_type: "TEA_TABLE" },
    ">": { block_type: "OAK_CHAIR", facing: "east" },
    "<": { block_type: "OAK_CHAIR", facing: "west" },
    l: { block_type: "LANTERN" },
    b: { block_type: "PICNIC_BLANKET" },
    u: { block_type: "PICNIC_BASKET" },
    c: { block_type: "CANDLES" },
  },
  layers: [
    // The fence, the flower bed, the tea table, the picnic and the gate's trellises
    ["fffffff", "foaoaof", "f>T<.cf", "f.l.bbf", "fd.ubbf", "f....df", "fft.tff"],
    // The arch's sides rising...
    archLayer("..t.t.."),
    archLayer("..t.t.."),
    // ...and its top across them, over the gate
    archLayer("..ttt.."),
  ],
};
