// castle-blocks.ts
//
// An abandoned castle's blocks, from its plan: roll the layout from the
// site's seed, lay the furniture, the plinth and floor, the stairs before
// the gate, the walls, the lintels over the gate and the keep's door and
// the portcullis, pierce the arrow slits and dress it — banners, cobwebs,
// ivy — in layout space, leave out the masonry hidden inside the rest,
// then turn the lot onto the site.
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
import { buildCastleGateways } from "./castle-gateways";
import { pierceCastleArrowSlits } from "./castle-arrow-slits";
import { dressAbandonedCastle } from "./castle-dressing";
import { CASTLE_MASONRY_CUBES } from "./castle-masonry";
import type { ICastleBuild, ICastleTileBlock } from "./CastleBuild";

/**
 * The blocks that fill their whole cell and can't be seen through: one of
 * these with the same (or the ground) on all six sides is hidden inside the
 * castle — the core of a thick wall or tower, the plinth under the floor —
 * and is left out, which halves what a castle sends and draws. Breaking
 * into a wall finds it hollow.
 */
const OPAQUE_CUBES: ReadonlySet<BlockType> = new Set<BlockType>([
  ...CASTLE_MASONRY_CUBES,
  "GRASS_BLOCK",
  "GRAVEL",
]);

const NEIGHBOURS = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
] as const;

function isHiddenCell(
  block: ICastleTileBlock,
  isOpaqueAt: (col: number, row: number, y: number) => boolean,
): boolean {
  return (
    OPAQUE_CUBES.has(block.block_type) &&
    NEIGHBOURS.every(([dc, dy, dr]) => isOpaqueAt(block.col + dc, block.row + dr, block.y + dy))
  );
}

/** The span of each axis of the builder's integer cell keys (layout tiles, cells about the floor). */
const CELL_KEY_SPAN = 128 as const satisfies number;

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

/** Build a castle's blocks in layout space, turned onto its site (the hidden ones left out unless asked for). */
function buildCastle(
  definition: ICastleStructureDefinition,
  site: IStructureSite,
  keep_hidden: boolean = false,
): WorldBlockDefinition[] {
  const layout = rollAbandonedCastleLayout(definition.castle, site.seed);
  const { plan, grid } = layout;
  // Integer keys (the layout is under CELL_KEY_SPAN tiles a side, and a
  // castle under that many cells tall about its floor): a castle is
  // thousands of cells, each looked up from all six sides
  const cells = new Map<number, ICastleTileBlock>();
  const keyOf = (col: number, row: number, y: number): number =>
    ((col + 1) * CELL_KEY_SPAN + (row + 1)) * CELL_KEY_SPAN + (y - site.floor_y + CELL_KEY_SPAN / 2);
  const groundCellY = new Map<number, number>();
  const toCell = (col: number, row: number) =>
    castleTileToCell(site, plan.width, plan.depth, col, row);
  const build: ICastleBuild = {
    spec: definition.castle,
    layout,
    site,
    groundY: (col, row) => {
      const key: number = (col + 1) * CELL_KEY_SPAN + (row + 1);
      let y: number | undefined = groundCellY.get(key);
      if (y === undefined) {
        y = castleSiteGroundCellY(site, ...toCell(col, row));
        groundCellY.set(key, y);
      }
      return y;
    },
    isWall: (col, row) =>
      col >= 0 && row >= 0 && col < grid.width && row < grid.depth && grid.walls[row * grid.width + col] === 1,
    wallColumnAt: (col, row) =>
      build.isWall(col, row) ? grid.wall_columns.get(row * grid.width + col) : undefined,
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
  buildCastleGateways(build);
  pierceCastleArrowSlits(build);
  dressAbandonedCastle(build);
  const isOpaqueAt = (col: number, row: number, y: number): boolean => {
    const block = cells.get(keyOf(col, row, y));
    return block ? OPAQUE_CUBES.has(block.block_type) : y < build.groundY(col, row);
  };
  const shown = [...cells.values()].filter(
    (block) => keep_hidden || !isHiddenCell(block, isOpaqueAt),
  );
  return shown.map((block) => {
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

/**
 * Every block of a planned castle — or, with `keep_hidden`, every block it
 * is made of, the ones hidden inside the rest included (built afresh, for
 * the tests that check what holds what up). With `uncached` it is built
 * afresh too and never cached: the map editor's castles, whose ground the
 * cache's key does not know (see `@/Prefabs`).
 */
export function abandonedCastleBlocks(
  definition: ICastleStructureDefinition,
  plan: IStructurePlan,
  opts: { keep_hidden?: boolean; uncached?: boolean } = {},
): WorldBlockDefinition[] {
  if (opts.keep_hidden || opts.uncached) {
    return buildCastle(definition, siteOf(plan), opts.keep_hidden === true);
  }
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
