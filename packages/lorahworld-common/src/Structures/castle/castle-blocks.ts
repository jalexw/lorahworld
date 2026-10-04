// castle-blocks.ts
//
// An abandoned castle's blocks, from its plan: roll the layout from the
// site's seed, lay the furniture, the plinth and paving, the stairs before
// the gate and the walls in layout space, then turn the lot onto the site.
// A castle spans several chunks and each of them asks for its share, so the
// built castle is cached (by site) with its blocks grouped per chunk; the
// blocks handed out are copies, so nothing downstream can change the cache.

import {
  blockCellChunkId,
  blockCellKey,
  createWorldBlock,
  type BlockCellKey,
  type WorldBlockDefinition,
} from "@/Blocks/Block";
import type { BlockType } from "@/Blocks/BlockType";
import type { ChunkId } from "@/ChunkCoordinates";
import type { ICastleStructureDefinition, IStructurePlan, IStructureSite } from "../StructureType";
import { rollAbandonedCastleLayout } from "./castle-layout";
import { castleSiteGroundCellY } from "./castle-site";
import { castleFacingToWorld, castleTileToCell } from "./castle-transform";
import { furnishAbandonedCastle } from "./castle-furniture";
import { buildCastleFloor, buildCastleGateStairs } from "./castle-floor";
import { buildCastleWallBlocks } from "./castle-walls";
import type { ICastleBuild, ICastleTileBlock } from "./CastleBuild";

/** How many built castles are kept. */
const BUILT_CASTLE_CACHE_SIZE = 8 as const satisfies number;

interface IBuiltCastle {
  readonly blocks: readonly WorldBlockDefinition[];
  readonly by_chunk: ReadonlyMap<ChunkId, readonly WorldBlockDefinition[]>;
}

const built = new Map<string, IBuiltCastle>();

function siteOf(plan: IStructurePlan): IStructureSite {
  if (!plan.site) {
    throw new Error(`A castle plan needs its site: '${plan.structure_id}'`);
  }
  return plan.site;
}

/** Build a castle's blocks in layout space, turned onto its site. */
function buildCastle(definition: ICastleStructureDefinition, site: IStructureSite): WorldBlockDefinition[] {
  const layout = rollAbandonedCastleLayout(definition.castle, site.seed);
  const { plan, grid } = layout;
  const cells = new Map<string, ICastleTileBlock>();
  const keyOf = (col: number, row: number, y: number): string => `${col},${row},${y}`;
  const toCell = (col: number, row: number) =>
    castleTileToCell(site, plan.width, plan.depth, col, row);
  const build: ICastleBuild = {
    spec: definition.castle,
    layout,
    site,
    groundY: (col, row) => castleSiteGroundCellY(site, ...toCell(col, row)),
    isWall: (col, row) =>
      col >= 0 && row >= 0 && col < grid.width && row < grid.depth && grid.walls[row * grid.width + col] === 1,
    emit: (block) => {
      cells.set(keyOf(block.col, block.row, block.y), block);
    },
    blockAt: (col, row, y): BlockType | undefined => cells.get(keyOf(col, row, y))?.block_type,
    taken: new Set<string>(),
  };
  furnishAbandonedCastle(build);
  buildCastleFloor(build);
  buildCastleGateStairs(build);
  buildCastleWallBlocks(build);
  return [...cells.values()].map((block) => {
    const [x, z] = toCell(block.col, block.row);
    return createWorldBlock(block.block_type, [x, block.y, z], {
      ...(block.facing ? { facing: castleFacingToWorld(site, block.facing) } : {}),
      ...(block.contents ? { contents: block.contents } : {}),
    });
  });
}

function builtCastle(definition: ICastleStructureDefinition, plan: IStructurePlan): IBuiltCastle {
  const site: IStructureSite = siteOf(plan);
  const key = `${plan.structure_id}@${site.seed}:${site.min_x},${site.min_z},${site.rotation},${site.floor_y}`;
  const cached = built.get(key);
  if (cached) {
    return cached;
  }
  const blocks: WorldBlockDefinition[] = buildCastle(definition, site);
  const by_chunk = new Map<ChunkId, WorldBlockDefinition[]>();
  for (const block of blocks) {
    const chunk_id: ChunkId = blockCellChunkId(
      block.position[0],
      block.position[2],
      site.ground.chunk_size,
    );
    let list = by_chunk.get(chunk_id);
    if (!list) {
      list = [];
      by_chunk.set(chunk_id, list);
    }
    list.push(block);
  }
  const result: IBuiltCastle = { blocks, by_chunk };
  if (built.size >= BUILT_CASTLE_CACHE_SIZE) {
    built.delete(built.keys().next().value!);
  }
  built.set(key, result);
  return result;
}

/** A copy nothing downstream can reach the cache through (cheaper than structuredClone). */
function copyBlock(block: WorldBlockDefinition): WorldBlockDefinition {
  const copy: WorldBlockDefinition = { ...block, position: [...block.position] };
  if (block.contents) {
    copy.contents = block.contents.map((item) =>
      item ? { ...item, ...(item.abilities ? { abilities: [...item.abilities] } : {}) } : null,
    );
  }
  return copy;
}

/** Every block of a planned castle. */
export function abandonedCastleBlocks(
  definition: ICastleStructureDefinition,
  plan: IStructurePlan,
): WorldBlockDefinition[] {
  return builtCastle(definition, plan).blocks.map(copyBlock);
}

/** The blocks of a planned castle that lie in one chunk. */
export function abandonedCastleBlocksInChunk(
  definition: ICastleStructureDefinition,
  plan: IStructurePlan,
  chunk_x: number,
  chunk_y: number,
): WorldBlockDefinition[] {
  const chunk_id: ChunkId = `(${chunk_x},${chunk_y})`;
  return (builtCastle(definition, plan).by_chunk.get(chunk_id) ?? []).map(copyBlock);
}

/** Cell keys of every block of a planned castle (for tests and clearings). */
export function abandonedCastleCellKeys(
  definition: ICastleStructureDefinition,
  plan: IStructurePlan,
): Set<BlockCellKey> {
  return new Set(
    builtCastle(definition, plan).blocks.map((block) => blockCellKey(...block.position)),
  );
}
