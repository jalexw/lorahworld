// castle-character.test.ts
//
// What gives an abandoned castle its character: the portcullis over the
// gate, the carved bands and arrow slits up its towers and keep, the
// keep's door lintel, the banners, armour and weapon racks, the ivy and
// cobwebs, and the weathered masonry — each where it belongs, and none of
// it in anyone's way.

import { describe, expect, test } from "bun:test";
import { blockCellKey, type WorldBlockDefinition } from "@/Blocks/Block";
import { getBlockTypeDefinition, type BlockType } from "@/Blocks/BlockType";
import { blockFacingStep } from "@/Blocks/block-facing";
import { isInRect, rectTiles } from "@/Dungeons/castle/castle-geometry";
import { castleGateRect } from "@/Dungeons/castle/castle-walls";
import {
  ABANDONED_CASTLE,
  abandonedCastleBlocks,
  castleSiteGroundCellY,
  planCastleSite,
  rollAbandonedCastleLayout,
  structureBlocks,
  type ICastleSiteChunk,
  type IStructurePlan,
} from "../index";
import { castleTileToCell } from "./castle-transform";
import { castleEdgeDistance, castleZoneAt } from "./castle-zones";
import { CASTLE_ARROW_SLIT_COURSES } from "./castle-arrow-slits";
import { CASTLE_BANNER_HEIGHT } from "./castle-dressing";
import { CASTLE_PORTCULLIS_EDGE_DISTANCE } from "./castle-gateways";
import { wallCourses } from "./CastleBuild";

const CHUNK_SIZE = 10;
const SPEC = ABANDONED_CASTLE.castle;

const PLANS: IStructurePlan[] = Array.from({ length: 12 }, (_, index) => {
  const ground = (chunk_x: number): ICastleSiteChunk => {
    const level: number = 2 - (Math.floor(chunk_x / 2) % 2);
    return { buildable: true, base_cell_y: level, top_cell_y: level };
  };
  const plan = planCastleSite(ABANDONED_CASTLE, 3000 + index * 7919, 40, 40, CHUNK_SIZE, ground);
  if (!plan) {
    throw new Error("expected a castle site");
  }
  return plan;
});

function castleOf(plan: IStructurePlan) {
  const site = plan.site!;
  const { plan: layout, grid } = rollAbandonedCastleLayout(SPEC, site.seed);
  const toCell = (col: number, row: number) => castleTileToCell(site, layout.width, layout.depth, col, row);
  const shown = structureBlocks(plan);
  const all = new Map(
    abandonedCastleBlocks(ABANDONED_CASTLE, plan, { keep_hidden: true }).map((block) => [
      blockCellKey(...block.position),
      block,
    ]),
  );
  const at = (col: number, row: number, y: number): WorldBlockDefinition | undefined =>
    all.get(blockCellKey(toCell(col, row)[0], y, toCell(col, row)[1]));
  const solidAt = (col: number, row: number, y: number): boolean => {
    const block = at(col, row, y);
    return block !== undefined && getBlockTypeDefinition(block.block_type).solid;
  };
  const isWall = (col: number, row: number): boolean => grid.walls[row * grid.width + col] === 1;
  /** How many courses a wall tile stands (a tower more than the curtain wall). */
  const courses = (col: number, row: number): number => {
    const column = grid.wall_columns.get(row * grid.width + col);
    return column ? wallCourses(column) : 0;
  };
  /** Every block of a type, with the layout tile it stands on. */
  const tilesOf = (block_type: BlockType): { col: number; row: number; block: WorldBlockDefinition }[] => {
    const found: { col: number; row: number; block: WorldBlockDefinition }[] = [];
    for (let row = 0; row < layout.depth; row++) {
      for (let col = 0; col < layout.width; col++) {
        const [x, z] = toCell(col, row);
        for (const block of shown) {
          if (block.block_type === block_type && block.position[0] === x && block.position[2] === z) {
            found.push({ col, row, block });
          }
        }
      }
    }
    return found;
  };
  return { site, layout, at, solidAt, isWall, courses, tilesOf, shown, toCell };
}

const CASTLES = PLANS.map(castleOf);

describe("an abandoned castle's gateways", () => {
  test("a portcullis hangs raised across the whole gate, a row in, under the lintel", () => {
    for (const { site, layout, tilesOf } of CASTLES) {
      const gate = castleGateRect(layout);
      const bars = tilesOf("IRON_PORTCULLIS");
      expect(bars).toHaveLength(gate.width);
      for (const { col, row, block } of bars) {
        expect(isInRect(gate, col, row)).toBeTrue();
        expect(castleEdgeDistance(layout, col, row)).toBe(CASTLE_PORTCULLIS_EDGE_DISTANCE);
        expect(block.position[1]).toBe(site.floor_y + SPEC.gate_height);
        expect(block.facing).toBeDefined();
      }
    }
  });

  test("the gate and the keep's door keep their opening clear, a lintel of chiseled stone over each", () => {
    for (const { site, layout, at, solidAt } of CASTLES) {
      const keepDoor = {
        col: layout.gate_col - 1,
        row: layout.keep.row + layout.keep.depth - 2,
        width: 3,
        depth: 2,
      };
      for (const rect of [castleGateRect(layout), keepDoor]) {
        for (const [col, row] of rectTiles(rect)) {
          // Headroom for anyone walking in under the portcullis's spikes
          for (let course = 1; course < SPEC.gate_height; course++) {
            expect(solidAt(col, row, site.floor_y + course)).toBeFalse();
          }
          expect(at(col, row, site.floor_y + SPEC.gate_height + 1)?.block_type).toBe("CHISELED_STONE_BRICKS");
        }
      }
    }
  });
});

describe("an abandoned castle's towers and keep", () => {
  test("a band of chiseled stone runs round every tower, roofing the walk's passage, and round the keep over its door", () => {
    for (const { site, layout, at, isWall, courses } of CASTLES) {
      const towerBand: number = SPEC.wall_height + SPEC.wall_walk_headroom + 1;
      let towers = 0;
      for (const [col, row] of rectTiles(layout.castle)) {
        if (!isWall(col, row)) continue;
        const zone = castleZoneAt(layout, col, row);
        if (zone === "keep") {
          expect(at(col, row, site.floor_y + SPEC.gate_height + 1)?.block_type).toBe("CHISELED_STONE_BRICKS");
        } else if (courses(col, row) > SPEC.wall_height) {
          towers++;
          expect(at(col, row, site.floor_y + towerBand)?.block_type).toBe("CHISELED_STONE_BRICKS");
        }
      }
      expect(towers).toBeGreaterThan(50);
    }
  });

  test("arrow slits pierce only the towers and the keep, at their two heights, each looking out on open air", () => {
    for (const { site, layout, at, isWall, courses, tilesOf } of CASTLES) {
      const slits = tilesOf("ARROW_SLIT");
      expect(slits.length).toBeGreaterThanOrEqual(24);
      for (const { col, row, block } of slits) {
        expect(isWall(col, row)).toBeTrue();
        const keep: boolean = castleZoneAt(layout, col, row) === "keep";
        expect(keep || courses(col, row) > SPEC.wall_height).toBeTrue();
        const course: number = block.position[1] - site.floor_y;
        expect(CASTLE_ARROW_SLIT_COURSES as readonly number[]).toContain(course);
        const open: boolean = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ].some(([dc, dr]) => at(col + dc!, row + dr!, block.position[1]) === undefined);
        expect(open).toBeTrue();
      }
    }
  });
});

describe("an abandoned castle's furnishings", () => {
  test("banners hang high on plain masonry, at the head of the hall and either side of the keep's door", () => {
    for (const { site, layout, tilesOf } of CASTLES) {
      const banners = tilesOf("HERALDIC_BANNER");
      expect(banners.length).toBeGreaterThanOrEqual(4);
      for (const { col, row, block } of banners) {
        expect(block.position[1]).toBe(site.floor_y + CASTLE_BANNER_HEIGHT);
        const inHall: boolean = isInRect(layout.throne_room, col, row);
        const byDoor: boolean = row === layout.keep.row + layout.keep.depth;
        expect(inHall || byDoor).toBeTrue();
      }
      expect(banners.filter(({ row }) => row === layout.throne_room.row)).toHaveLength(2);
      expect(banners.filter(({ row }) => row === layout.keep.row + layout.keep.depth)).toHaveLength(2);
    }
  });

  test("suits of armour line the hall facing its aisle, and weapon racks stand in pairs against the curtain wall", () => {
    for (const { site, layout, tilesOf } of CASTLES) {
      const suits = tilesOf("SUIT_OF_ARMOR");
      expect(suits.length).toBeGreaterThan(0);
      for (const { col, row, block } of suits) {
        expect(isInRect(layout.throne_room, col, row)).toBeTrue();
        expect(block.position[1]).toBe(site.floor_y + 1);
      }
      const racks = tilesOf("WEAPON_RACK");
      expect(racks.length % 2).toBe(0);
      expect(racks.length).toBeGreaterThan(0);
      for (const { col, row, block } of racks) {
        expect(castleZoneAt(layout, col, row)).toBe("courtyard");
        expect(block.position[1]).toBe(site.floor_y + 1);
      }
    }
  });

  test("every hung block has a solid wall at its back, in the world's own cells", () => {
    for (const { shown } of CASTLES) {
      const cells = new Map(shown.map((block) => [blockCellKey(...block.position), block]));
      for (const block of shown) {
        const shape = getBlockTypeDefinition(block.block_type).shape;
        if (shape !== "ivy" && shape !== "wall_banner" && shape !== "weapon_rack") continue;
        const [x, y, z] = block.position;
        const [dx, dz] = blockFacingStep(block.facing!);
        const back = cells.get(blockCellKey(x - dx, y, z - dz));
        // Hidden masonry is left out of what is shown, never what a face rests on
        expect(back !== undefined && getBlockTypeDefinition(back.block_type).solid).toBeTrue();
      }
    }
  });

  test("the suits of armour face the hall's aisle", () => {
    for (const { layout, toCell, tilesOf } of CASTLES) {
      const [aisle_x, aisle_z] = toCell(layout.gate_col, layout.throne_room.row);
      for (const { block } of tilesOf("SUIT_OF_ARMOR")) {
        const [dx, dz] = blockFacingStep(block.facing!);
        const [x, , z] = block.position;
        // Stepping the way it faces brings it nearer the aisle
        const before = Math.abs(x - aisle_x) + Math.abs(z - aisle_z);
        const after = Math.abs(x + dx - aisle_x) + Math.abs(z + dz - aisle_z);
        expect(after).toBeLessThan(before);
      }
    }
  });
});

describe("an abandoned castle overgrown", () => {
  test("ivy climbs the walls outside and in, unbroken from its foot, never in the hall", () => {
    for (const { site, layout, tilesOf } of CASTLES) {
      const ivy = tilesOf("IVY");
      expect(ivy.length).toBeGreaterThan(40);
      const cells = new Set(ivy.map(({ block }) => blockCellKey(...block.position)));
      let outside = 0;
      for (const { col, row, block } of ivy) {
        const zone = castleZoneAt(layout, col, row);
        expect(zone).not.toBe("keep");
        if (zone === "outside") outside++;
        const [x, y, z] = block.position;
        const foot: number = zone === "outside" ? castleSiteGroundCellY(site, x, z) : site.floor_y + 1;
        expect(y === foot || cells.has(blockCellKey(x, y - 1, z))).toBeTrue();
      }
      expect(outside).toBeGreaterThan(0);
      expect(outside).toBeLessThan(ivy.length);
    }
  });

  test("cobwebs gather only in the hall's corners and up in the walk's passages", () => {
    for (const { site, layout, tilesOf } of CASTLES) {
      for (const { col, row, block } of tilesOf("COBWEB")) {
        const y: number = block.position[1];
        const inHall: boolean = isInRect(layout.throne_room, col, row) && y === site.floor_y + 1;
        const inPassage: boolean = y === site.floor_y + SPEC.wall_height + SPEC.wall_walk_headroom;
        expect(inHall || inPassage).toBeTrue();
      }
    }
  });

  test("the walls are weathered: moss creeps up from their foot and cracked bricks patch them", () => {
    let low = 0;
    let lowMossy = 0;
    let high = 0;
    let highMossy = 0;
    for (const { site, shown } of CASTLES) {
      const counts = new Map<string, number>();
      for (const block of shown) {
        counts.set(block.block_type, (counts.get(block.block_type) ?? 0) + 1);
        const course: number = block.position[1] - site.floor_y;
        if (!["STONE_BRICKS", "MOSSY_STONE_BRICKS", "CRACKED_STONE_BRICKS"].includes(block.block_type)) continue;
        if (course >= 0 && course <= 1) {
          low++;
          if (block.block_type === "MOSSY_STONE_BRICKS") lowMossy++;
        } else if (course >= 4) {
          high++;
          if (block.block_type === "MOSSY_STONE_BRICKS") highMossy++;
        }
      }
      expect(counts.get("CRACKED_STONE_BRICKS") ?? 0).toBeGreaterThan(50);
      expect(counts.get("MOSSY_STONE_BRICKS") ?? 0).toBeGreaterThan(50);
      expect(counts.has("MOSSY_STONE")).toBeFalse();
    }
    expect(lowMossy / low).toBeGreaterThan((highMossy / high) * 2);
  });
});
