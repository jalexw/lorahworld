// village-blocks.ts
//
// A village's blocks in world cells: the centrepiece, the market stalls,
// every building and farm plot (the map editor's prefabs, set on the ground
// made level for them at their anchors and turns) and the decor its passes
// laid (`decor/`), each at the level the village's ground has there
// (`village-elevation.ts`). Each cell is claimed by the first block laid in it.
// Built once per village and cached, grouped by chunk, so each chunk the
// village covers lays only its own share.

import { blockCellKey, createWorldBlock, type BlockCellKey, type WorldBlockDefinition } from "@/Blocks/Block";
import { getPrefabDefinition } from "@/Prefabs/prefabs/registry";
import type { IVillageSite, IVillageStructureDefinition } from "@/Structures/StructureType";
import type { IVillageBuilding } from "./village-building";
import { villageElevation, type IVillageElevation } from "./village-elevation";
import { villagePlanLayout } from "./village-site";

function buildingBlocks(
  building: IVillageBuilding,
  site: IVillageSite,
  elevation: IVillageElevation,
): WorldBlockDefinition[] {
  return getPrefabDefinition(building.prefab_id).place({
    anchor: [site.centre_x + building.x, elevation.buildingY(building), site.centre_z + building.z],
    rotation: building.rotation,
    seed: 0,
  }).blocks;
}

/** Every block of a village, each cell once. */
export function villageBlocks(
  definition: IVillageStructureDefinition,
  site: IVillageSite,
): WorldBlockDefinition[] {
  const layout = villagePlanLayout(definition, site);
  const elevation = villageElevation(definition, site);
  const laid: WorldBlockDefinition[] = [
    ...[layout.centrepiece, ...layout.stalls, ...layout.buildings, ...layout.plots].flatMap((building) =>
      buildingBlocks(building, site, elevation),
    ),
    ...layout.decor.map(({ block_type, x, z, dy, facing, growth_stage, rest_x = x, rest_z = z }) =>
      createWorldBlock(block_type, [site.centre_x + x, elevation.cellY(rest_x, rest_z) + dy, site.centre_z + z], {
        facing,
        growth_stage,
      }),
    ),
  ];
  const seen = new Set<BlockCellKey>();
  return laid.filter(({ position: [x, y, z] }) => {
    const key = blockCellKey(x, y, z);
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

const byChunk = new Map<string, Map<string, WorldBlockDefinition[]>>();
const MAX_CACHED_VILLAGES = 32 as const satisfies number;

/** The blocks of a village that lie in one chunk (copies; the cache keeps its own). */
export function villageBlocksInChunk(
  definition: IVillageStructureDefinition,
  site: IVillageSite,
  chunk_x: number,
  chunk_y: number,
  chunk_size: number,
): WorldBlockDefinition[] {
  const key = `${definition.structure_id}:${site.seed}:${site.centre_x},${site.centre_z},${site.floor_y}:${site.max_extent ?? ""}:${chunk_size}`;
  let chunks = byChunk.get(key);
  if (!chunks) {
    chunks = new Map();
    for (const block of villageBlocks(definition, site)) {
      const chunk = `${Math.floor(block.position[0] / chunk_size)},${Math.floor(block.position[2] / chunk_size)}`;
      let blocks = chunks.get(chunk);
      if (!blocks) {
        blocks = [];
        chunks.set(chunk, blocks);
      }
      blocks.push(block);
    }
    if (byChunk.size >= MAX_CACHED_VILLAGES) {
      byChunk.delete(byChunk.keys().next().value!);
    }
    byChunk.set(key, chunks);
  }
  return (chunks.get(`${chunk_x},${chunk_y}`) ?? []).map((block) => ({
    ...block,
    position: [block.position[0], block.position[1], block.position[2]],
  }));
}
