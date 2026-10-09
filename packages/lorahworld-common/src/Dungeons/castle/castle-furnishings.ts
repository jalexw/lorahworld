// castle-furnishings.ts
//
// What a castle is furnished with besides its walls: the drawbridge's
// planks lowered across the moat (their tops flush with the banks), a tile
// wider each side than the gate and railed along both edges, so the way
// across stays the gate's width and nobody steps off it into the water; stone
// steps up out of the moat every few tiles along its outer bank (the water
// lies deeper than anyone can jump), the crimson carpet up the throne
// room — broken only where the way out will open before the throne —, the
// throne itself, war banners along the carpet, beside the throne and either
// side of the drawbridge, and braziers about the shore, the courtyards and
// the hall.

import type { DungeonTile } from "../DungeonLayout";
import type { IDungeonFeatureBlock } from "../dungeon-layout-features";
import { exitGateRoomTiles } from "../parse-dungeon-map";
import type { ICastleDungeonLayoutSpec } from "./CastleLayoutSpec";
import { isCastleWall, type ICastleGrid, type ITileRect } from "./castle-geometry";
import { CASTLE_GATE_WIDTH, type ICastlePlan } from "./castle-plan";

/** Tiles between the steps up out of the moat, along its outer bank. */
export const CASTLE_MOAT_STEP_SPACING = 6 as const satisfies number;

/** How wide the drawbridge's deck is: the gate's width, and a railing either side. */
export const CASTLE_DRAWBRIDGE_WIDTH: number = CASTLE_GATE_WIDTH + 2;

export interface ICastleFurnishings {
  blocks: IDungeonFeatureBlock[];
  braziers: DungeonTile[];
  /** The tiles now spoken for: the way out's, and everything standing on the floor but the carpet. */
  taken: Set<string>;
}

const tileKey = (tile: DungeonTile): string => `${tile[0]},${tile[1]}`;

function drawbridge(plan: ICastlePlan): IDungeonFeatureBlock[] {
  const blocks: IDungeonFeatureBlock[] = [];
  const half: number = Math.floor(CASTLE_DRAWBRIDGE_WIDTH / 2);
  const firstRow: number = plan.castle.row + plan.castle.depth;
  for (let row = firstRow; row < firstRow + plan.moat_width; row++) {
    for (let col = plan.gate_col - half; col <= plan.gate_col + half; col++) {
      blocks.push({ block_type: "DRAWBRIDGE", tile: [col, row], up: -1 });
    }
    // The railings on the deck's edges, facing out over the water
    blocks.push(
      { block_type: "DRAWBRIDGE_RAILING", tile: [plan.gate_col - half, row], up: 0, facing: "west" },
      { block_type: "DRAWBRIDGE_RAILING", tile: [plan.gate_col + half, row], up: 0, facing: "east" },
    );
  }
  return blocks;
}

/** The steps: a stack of stone up to a level below the bank, on the moat's outermost tiles. */
function moatSteps(plan: ICastlePlan, moat_depth: number): IDungeonFeatureBlock[] {
  const { moat } = plan;
  const blocks: IDungeonFeatureBlock[] = [];
  let along = 0;
  // Round the moat's outer edge, clockwise from its north-west corner
  const edge: DungeonTile[] = [];
  for (let col = moat.col; col < moat.col + moat.width; col++) edge.push([col, moat.row]);
  for (let row = moat.row + 1; row < moat.row + moat.depth; row++) edge.push([moat.col + moat.width - 1, row]);
  for (let col = moat.col + moat.width - 2; col >= moat.col; col--) edge.push([col, moat.row + moat.depth - 1]);
  for (let row = moat.row + moat.depth - 2; row > moat.row; row--) edge.push([moat.col, row]);
  for (const tile of edge) {
    along += 1;
    const nearBridge: boolean =
      tile[1] === moat.row + moat.depth - 1 && Math.abs(tile[0] - plan.gate_col) <= CASTLE_GATE_WIDTH;
    if (along % CASTLE_MOAT_STEP_SPACING !== 0 || nearBridge) {
      continue;
    }
    for (let up = -moat_depth; up <= -2; up++) {
      blocks.push({ block_type: "CASTLE_WALL", tile, up });
    }
  }
  return blocks;
}

function throneRoom(plan: ICastlePlan): IDungeonFeatureBlock[] {
  const blocks: IDungeonFeatureBlock[] = [];
  const [gc, throneRow] = plan.throne;
  const exitRow: number = plan.exit[1];
  const doorRow: number = plan.keep.row + plan.keep.depth - 1;
  const half: number = Math.floor(CASTLE_GATE_WIDTH / 2);
  for (let row = throneRow + 1; row <= doorRow; row++) {
    if (Math.abs(row - exitRow) <= 1) {
      continue;
    }
    for (let col = gc - half; col <= gc + half; col++) {
      blocks.push({ block_type: "ROYAL_CARPET", tile: [col, row], up: 0 });
    }
  }
  blocks.push({ block_type: "DEMON_THRONE", tile: plan.throne, up: 0 });
  const room: ITileRect = plan.throne_room;
  for (let row = throneRow; row < room.row + room.depth - 1; row += 3) {
    if (row !== throneRow && row < exitRow + 3) {
      continue;
    }
    for (const side of [-1, 1]) {
      blocks.push({ block_type: "DEMON_BANNER", tile: [gc + side * (half + 1), row], up: 0 });
    }
  }
  return blocks;
}

function approachBanners(plan: ICastlePlan): IDungeonFeatureBlock[] {
  const half: number = Math.floor(CASTLE_GATE_WIDTH / 2);
  return [-1, 1].map((side) => ({
    block_type: "DEMON_BANNER" as const,
    tile: [plan.gate_col + side * (half + 1), plan.approach.row] as DungeonTile,
    up: 0,
  }));
}

function corners(rect: ITileRect): DungeonTile[] {
  return [
    [rect.col, rect.row],
    [rect.col + rect.width - 1, rect.row],
    [rect.col, rect.row + rect.depth - 1],
    [rect.col + rect.width - 1, rect.row + rect.depth - 1],
  ];
}

function planBraziers(grid: ICastleGrid, plan: ICastlePlan, taken: Set<string>): DungeonTile[] {
  const half: number = Math.floor(CASTLE_GATE_WIDTH / 2);
  const gc: number = plan.gate_col;
  const keepFront: number = plan.keep.row + plan.keep.depth;
  const candidates: DungeonTile[] = [
    // Either side of the drawbridge on the shore
    [gc - half - 3, plan.approach.row],
    [gc + half + 3, plan.approach.row],
    // Either side of the keep's door, and in the throne room's corners
    [gc - half - 3, keepFront],
    [gc + half + 3, keepFront],
    ...corners(plan.throne_room),
    // Each courtyard's corners, inside the curtain wall's towers
    ...plan.wards.flatMap((ward) => corners(ward.rect)),
  ];
  const braziers: DungeonTile[] = [];
  for (const tile of candidates) {
    // A corner a tower juts into gets its brazier a step further in
    const spot: DungeonTile | undefined = [tile, ...stepsInward(tile, plan)].find(
      (candidate) => !isCastleWall(grid, candidate[0], candidate[1]) && !taken.has(tileKey(candidate)),
    );
    if (spot) {
      taken.add(tileKey(spot));
      braziers.push(spot);
    }
  }
  return braziers;
}

/** A corner tile's next two tiles towards the castle's middle, diagonally. */
function stepsInward(tile: DungeonTile, plan: ICastlePlan): DungeonTile[] {
  const dc: number = tile[0] < plan.gate_col ? 1 : -1;
  const middleRow: number = plan.castle.row + Math.floor(plan.castle.depth / 2);
  const dr: number = tile[1] < middleRow ? 1 : -1;
  return [1, 2].map((step): DungeonTile => [tile[0] + dc * step, tile[1] + dr * step]);
}

/**
 * @param reserved tiles already spoken for (the stairs up to the wall walk
 *   and the room before them): nothing is stood there.
 */
export function furnishCastle(
  grid: ICastleGrid,
  plan: ICastlePlan,
  spec: Pick<ICastleDungeonLayoutSpec, "moat_depth">,
  reserved: readonly DungeonTile[] = [],
): ICastleFurnishings {
  const blocks: IDungeonFeatureBlock[] = [
    ...drawbridge(plan),
    ...moatSteps(plan, spec.moat_depth),
    ...throneRoom(plan),
    ...approachBanners(plan),
  ].filter((block) => block.up < 0 || !isCastleWall(grid, block.tile[0], block.tile[1]));
  // The way out's ground stays clear of everything
  const taken = new Set<string>([...exitGateRoomTiles(plan.exit), ...reserved].map(tileKey));
  const furnished: IDungeonFeatureBlock[] = blocks.filter(
    (block) => block.up < 0 || !taken.has(tileKey(block.tile)),
  );
  // Nothing else goes where furniture stands — but monsters may tread the carpet
  for (const block of furnished) {
    if (block.up >= 0 && block.block_type !== "ROYAL_CARPET") {
      taken.add(tileKey(block.tile));
    }
  }
  return { blocks: furnished, braziers: planBraziers(grid, plan, taken), taken };
}
