// tutorial-layout.ts
//
// The tutorial map (see `tutorial-map.ts`) resolved to a tile layout — the
// same `IDungeonLayout` a dungeon resolves to, so the shared layout world
// builder lays it out (`tutorial-terrain-generator.ts`) and the simulation
// finds its arrival tiles, its rift's tile and its training dummies' posts
// where the dungeons keep theirs. On top of the walls and floor: the
// ledges and the gravel paths as ground patches, and the fences, flowers,
// trees and crafting stations as feature blocks, each laid on its tile's
// ground. Pure, and strict like the dungeon parser — a ragged map, an open
// edge, a missing entry or exit, no room for the rift's arch or an area
// off the floor throws — and worked out once.

import type { BlockType } from "@/Blocks/BlockType";
import type { TerrainType } from "@/Terrain";
import type {
  DungeonTile,
  IDungeonLayout,
  IDungeonMonsterSpawn,
  IDungeonTileArea,
} from "@/Dungeons/DungeonLayout";
import { isTileInDungeonArea } from "@/Dungeons/DungeonLayout";
import type {
  IDungeonFeatureBlock,
  IDungeonGroundPatch,
} from "@/Dungeons/dungeon-layout-features";
import { hasRoomForExitGate } from "@/Dungeons/parse-dungeon-map";
import {
  TUTORIAL_AREAS,
  TUTORIAL_MAP,
  TUTORIAL_MAP_LEGEND,
  tutorialAreaIds,
  type TutorialAreaId,
} from "./tutorial-map";

/** The vale's grass floor. */
export const TUTORIAL_FLOOR_TERRAIN_TYPE = "GRASS" as const satisfies TerrainType;

/** The flowers dotted about, picked in turn by tile. */
const TUTORIAL_FLOWERS: readonly BlockType[] = ["DAISY", "POPPY", "TULIP", "BLUEBELL"];

/** How tall a tree's trunk stands under its crown. */
export const TUTORIAL_TREE_TRUNK_HEIGHT = 3 as const satisfies number;

/** The tutorial vale's layout, plus the areas its steps send players to. */
export interface ITutorialLayout extends IDungeonLayout {
  readonly areas: Readonly<Record<TutorialAreaId, IDungeonTileArea>>;
}

/** An oak: its trunk on the tile, a crown of leaves over and round its top. */
function treeBlocks(tile: DungeonTile, level: number): IDungeonFeatureBlock[] {
  const [col, row] = tile;
  const blocks: IDungeonFeatureBlock[] = [];
  for (let up = 0; up < TUTORIAL_TREE_TRUNK_HEIGHT; up++) {
    blocks.push({ block_type: "WOOD_LOG", tile, up: level + up });
  }
  const crown: number = level + TUTORIAL_TREE_TRUNK_HEIGHT;
  for (let dz = -1; dz <= 1; dz++) {
    for (let dx = -1; dx <= 1; dx++) {
      blocks.push({ block_type: "LEAVES", tile: [col + dx, row + dz], up: crown });
      if (Math.abs(dx) + Math.abs(dz) <= 1) {
        blocks.push({ block_type: "LEAVES", tile: [col + dx, row + dz], up: crown + 1 });
      }
    }
  }
  return blocks;
}

/** The ground level a map character stands for (0 but on a ledge). */
function levelOf(character: string): number {
  if (character === TUTORIAL_MAP_LEGEND.ledge_1) {
    return 1;
  }
  if (character === TUTORIAL_MAP_LEGEND.ledge_2) {
    return 2;
  }
  return 0;
}

const KNOWN_CHARACTERS: ReadonlySet<string> = new Set(Object.values(TUTORIAL_MAP_LEGEND));

/**
 * Resolve a tutorial map to its layout. Exported for tests (a broken map
 * must throw); the game reads {@link getTutorialLayout}.
 */
export function parseTutorialMap(
  rows: readonly string[],
  areas: Readonly<Record<TutorialAreaId, IDungeonTileArea>>,
): ITutorialLayout {
  const legend = TUTORIAL_MAP_LEGEND;
  const depth: number = rows.length;
  const width: number = rows[0]?.length ?? 0;
  if (depth < 3 || width < 3) {
    throw new Error("The tutorial map needs at least 3×3 tiles");
  }
  const walls = new Uint8Array(width * depth);
  const entry: DungeonTile[] = [];
  const exits: DungeonTile[] = [];
  const monsters: IDungeonMonsterSpawn[] = [];
  const braziers: DungeonTile[] = [];
  const ground: IDungeonGroundPatch[] = [];
  const blocks: IDungeonFeatureBlock[] = [];
  rows.forEach((line: string, row: number): void => {
    if (line.length !== width) {
      throw new Error(`Tutorial map row ${row} is ${line.length} wide, not ${width}`);
    }
    [...line].forEach((character: string, col: number): void => {
      if (!KNOWN_CHARACTERS.has(character)) {
        throw new Error(`Unknown character '${character}' at (${col}, ${row}) of the tutorial map`);
      }
      const tile: DungeonTile = [col, row];
      const edge: boolean = row === 0 || col === 0 || row === depth - 1 || col === width - 1;
      if (character === legend.wall) {
        walls[row * width + col] = 1;
        return;
      }
      if (edge) {
        throw new Error(`The tutorial map is open at (${col}, ${row}): its edge must be wall`);
      }
      const level: number = levelOf(character);
      if (level !== 0) {
        ground.push({ col, row, width: 1, depth: 1, level, terrain_type: TUTORIAL_FLOOR_TERRAIN_TYPE });
      }
      switch (character) {
        case legend.entry:
          entry.push(tile);
          break;
        case legend.exit:
          exits.push(tile);
          break;
        case legend.brazier:
          braziers.push(tile);
          break;
        case legend.dummy:
          monsters.push({ spawn_id: monsters.length, mob_type_id: "training_dummy", tile, boss: false });
          break;
        case legend.path:
          ground.push({ col, row, width: 1, depth: 1, level: 0, terrain_type: "GRAVEL" });
          break;
        case legend.fence:
          blocks.push({ block_type: "OAK_FENCE", tile, up: level });
          break;
        case legend.flower:
          blocks.push({
            block_type: TUTORIAL_FLOWERS[(col + row) % TUTORIAL_FLOWERS.length]!,
            tile,
            up: level,
          });
          break;
        case legend.tree:
          blocks.push(...treeBlocks(tile, level));
          break;
        case legend.workbench:
          blocks.push({ block_type: "WORKBENCH", tile, up: level });
          break;
        case legend.alchemy_table:
          blocks.push({ block_type: "ALCHEMY_TABLE", tile, up: level });
          break;
        default:
          break;
      }
    });
  });
  const isWall = (col: number, row: number): boolean =>
    col < 0 || row < 0 || col >= width || row >= depth || walls[row * width + col] === 1;
  if (entry.length === 0) {
    throw new Error("The tutorial map has no entry tile");
  }
  if (exits.length !== 1) {
    throw new Error(`The tutorial map needs exactly one exit tile (it has ${exits.length})`);
  }
  const exit: DungeonTile = exits[0]!;
  if (!hasRoomForExitGate(isWall, exit)) {
    throw new Error("The tutorial map's exit has no room round it for the rift's arch");
  }
  for (const area_id of tutorialAreaIds) {
    const area: IDungeonTileArea = areas[area_id];
    for (let row = area.row; row < area.row + area.depth; row++) {
      for (let col = area.col; col < area.col + area.width; col++) {
        if (isWall(col, row)) {
          throw new Error(`Tutorial area '${area_id}' covers a wall at (${col}, ${row})`);
        }
      }
    }
  }
  for (const block of blocks) {
    const [col, row] = block.tile;
    if (isWall(col, row)) {
      throw new Error(`A ${block.block_type} of the tutorial map stands in a wall at (${col}, ${row})`);
    }
  }
  return {
    width,
    depth,
    walls,
    entry,
    exit,
    monsters,
    braziers,
    features: { wall_columns: new Map(), ground, blocks },
    areas,
  };
}

let layout: ITutorialLayout | null = null;

/** The tutorial vale's layout (the same for every seed). */
export function getTutorialLayout(): ITutorialLayout {
  return (layout ??= parseTutorialMap(TUTORIAL_MAP, TUTORIAL_AREAS));
}

/** The area of the vale a tile lies in, if any (the first that holds it). */
export function tutorialAreaAt(
  tutorial: Pick<ITutorialLayout, "areas">,
  col: number,
  row: number,
): TutorialAreaId | null {
  for (const area_id of tutorialAreaIds) {
    if (isTileInDungeonArea(tutorial.areas[area_id], col, row)) {
      return area_id;
    }
  }
  return null;
}
