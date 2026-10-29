// abandoned-castle.ts
//
// The overworld's abandoned castle (see `@/Structures`, "Abandoned
// castles") as a prefab: rolled from the placement's seed — its layout,
// its ruin, its loot — turned with the placement, its floor laid in the
// anchor's cell with its footprint centred on it, and raised on a
// cobblestone plinth down to the ground under every column (the site's
// ground is kept per column rather than per chunk, so the plinth follows
// whatever the editor set it on). Without a ground to read the floor is
// all there is below the walls.

import type { IStructurePlan, IStructureSite } from "@/Structures/StructureType";
import { ABANDONED_CASTLE } from "@/Structures/structures/abandoned-castle";
import { rollAbandonedCastleLayout } from "@/Structures/castle/castle-layout";
import { rotatedCastleSize } from "@/Structures/castle/castle-transform";
import { abandonedCastleBlocks } from "@/Structures/castle/castle-blocks";
import {
  MAX_PREFAB_FOUNDATION_DEPTH,
  type IPrefabBounds,
  type IPrefabDefinition,
  type IPrefabPlacementContext,
} from "../PrefabType";

/** The castle's site at a placement: footprint centred on the anchor, floor in its cell. */
function castleSite(context: IPrefabPlacementContext): IStructureSite {
  const { plan } = rollAbandonedCastleLayout(ABANDONED_CASTLE.castle, context.seed);
  const [size_x, size_z] = rotatedCastleSize(plan.width, plan.depth, context.rotation);
  const [ax, floor_y, az] = context.anchor;
  const min_x: number = ax - Math.floor(size_x / 2);
  const min_z: number = az - Math.floor(size_z / 2);
  const cell_y: number[] = [];
  for (let z = min_z; z < min_z + size_z; z++) {
    for (let x = min_x; x < min_x + size_x; x++) {
      const ground: number = context.groundCellY?.(x, z) ?? floor_y;
      cell_y.push(Math.min(floor_y, Math.max(floor_y - MAX_PREFAB_FOUNDATION_DEPTH, ground)));
    }
  }
  return {
    seed: context.seed >>> 0,
    rotation: context.rotation,
    min_x,
    min_z,
    size_x,
    size_z,
    floor_y,
    ground: { chunk_size: 1, chunk_x: min_x, chunk_y: min_z, columns: size_x, rows: size_z, cell_y },
  };
}

function castlePlan(site: IStructureSite): IStructurePlan {
  return {
    structure_id: ABANDONED_CASTLE.structure_id,
    anchor: [site.min_x + Math.floor(site.size_x / 2), site.floor_y + 1, site.min_z + Math.floor(site.size_z / 2)],
    site,
  };
}

/** How many cells a castle rises above its floor, by seed and rotation (built once each, on level ground). */
const castleHeights = new Map<string, number>();
const CASTLE_HEIGHT_CACHE_SIZE = 16 as const satisfies number;

function castleHeight(context: IPrefabPlacementContext): number {
  const key = `${context.seed >>> 0}:${context.rotation}`;
  const cached: number | undefined = castleHeights.get(key);
  if (cached !== undefined) {
    return cached;
  }
  const site: IStructureSite = castleSite({ seed: context.seed, rotation: context.rotation, anchor: [0, 0, 0] });
  let height = 0;
  for (const block of abandonedCastleBlocks(ABANDONED_CASTLE, castlePlan(site), { uncached: true })) {
    height = Math.max(height, block.position[1]);
  }
  if (castleHeights.size >= CASTLE_HEIGHT_CACHE_SIZE) {
    castleHeights.delete(castleHeights.keys().next().value!);
  }
  castleHeights.set(key, height);
  return height;
}

function castleBounds(context: IPrefabPlacementContext): IPrefabBounds {
  const site: IStructureSite = castleSite({ ...context, groundCellY: undefined });
  return {
    min: [site.min_x, site.floor_y, site.min_z],
    max: [site.min_x + site.size_x - 1, site.floor_y + castleHeight(context), site.min_z + site.size_z - 1],
  };
}

export const ABANDONED_CASTLE_PREFAB: IPrefabDefinition = {
  prefab_id: "abandoned_castle",
  display_name: ABANDONED_CASTLE.display_name,
  description: `${ABANDONED_CASTLE.description} Every seed rolls another: its plan, its ruin and the loot in its chests.`,
  seeded: true,
  bounds: castleBounds,
  place: (context) => ({
    blocks: abandonedCastleBlocks(ABANDONED_CASTLE, castlePlan(castleSite(context)), { uncached: true }),
    bounds: castleBounds(context),
  }),
};

export default ABANDONED_CASTLE_PREFAB;
