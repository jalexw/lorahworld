// apiary-model.ts
//
// The apiary, layer by layer (see `../voxel-model.ts`): a bee garden seven
// blocks square, fenced in oak with a gate in the middle of its south side,
// planted thick with the flowers bees love — lavender, sunflowers, daisies,
// cornflowers and poppies — round three bee hives standing on log stumps
// (each set down part full, `APIARY_HIVE_GROWTH_STAGE`, filling the faster
// for the flowers round it — see `@/Farming`), and a barrel for the honey
// with a lantern on it. Columns run west to east, rows north to south.

import type { IVoxelModelSpec } from "../voxel-model";

const EMPTY_ROW = "......." as const;

/** How full the apiary's hives are when it is set down: half way to their honey. */
export const APIARY_HIVE_GROWTH_STAGE = 2 as const satisfies number;

export const APIARY_MODEL: IVoxelModelSpec = {
  legend: {
    f: { block_type: "OAK_FENCE" },
    L: { block_type: "WOOD_LOG" },
    H: { block_type: "BEE_HIVE", growth_stage: APIARY_HIVE_GROWTH_STAGE },
    R: { block_type: "BARREL" },
    l: { block_type: "LANTERN" },
    a: { block_type: "LAVENDER" },
    s: { block_type: "SUNFLOWER" },
    d: { block_type: "DAISY" },
    c: { block_type: "CORNFLOWER" },
    o: { block_type: "POPPY" },
  },
  layers: [
    // The fence and its gate, the stumps and the barrel among the flowers
    ["fffffff", "faLsLaf", "fdcocdf", "faLsRaf", "fdcocdf", "fas.saf", "fff.fff"],
    // The hives on their stumps, the lantern on the barrel
    [EMPTY_ROW, "..H.H..", EMPTY_ROW, "..H.l..", EMPTY_ROW, EMPTY_ROW, EMPTY_ROW],
  ],
};
