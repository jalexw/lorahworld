import { describe, expect, test } from "bun:test";
import { blockCellKey } from "@/Blocks/Block";
import { getBlockTypeDefinition } from "@/Blocks/BlockType";
import { TOWN, VILLAGE } from "@/Structures";
import type { IVillageStructureDefinition } from "@/Structures/StructureType";
import {
  planVillageLayout,
  villageBlocks,
  villageBuildingFrontPost,
  villageBuildingRect,
  villageFrontDirection,
  villageSiteFootprint,
  rectContainsCell,
  rectsOverlap,
  type IVillageLayout,
} from ".";

const SEEDS: readonly number[] = Array.from({ length: 40 }, (_, i) => (i + 1) * 104_729);
const KINDS: readonly IVillageStructureDefinition[] = [VILLAGE, TOWN].map((definition) => {
  if (definition.layout !== "village") throw new Error("not a village");
  return definition;
});

function forEachLayout(visit: (definition: IVillageStructureDefinition, layout: IVillageLayout, seed: number) => void) {
  for (const definition of KINDS) {
    for (const seed of SEEDS) {
      visit(definition, planVillageLayout(definition.village, seed), seed);
    }
  }
}

describe("a village's layout", () => {
  test("is the same for the same seed", () => {
    for (const definition of KINDS) {
      expect(planVillageLayout(definition.village, 99)).toEqual(planVillageLayout(definition.village, 99));
    }
  });

  test("keeps every building inside its reach, out of the square and the roads, and apart from the others", () => {
    forEachLayout((definition, layout) => {
      const limit = definition.village.max_extent;
      const rects = layout.buildings.map(villageBuildingRect);
      rects.forEach((rect, i) => {
        expect(rect.min_x).toBeGreaterThanOrEqual(-limit);
        expect(rect.max_x).toBeLessThanOrEqual(limit);
        expect(rect.min_z).toBeGreaterThanOrEqual(-limit);
        expect(rect.max_z).toBeLessThanOrEqual(limit);
        expect(rectsOverlap(rect, layout.square)).toBe(false);
        for (const road of layout.roads) {
          expect(rectsOverlap(rect, road.rect)).toBe(false);
        }
        for (const other of rects.slice(i + 1)) {
          expect(rectsOverlap(rect, other, 1)).toBe(false);
        }
      });
      expect(layout.buildings.length).toBeLessThanOrEqual(definition.village.max_buildings);
    });
  });

  test("faces every building's door onto the square or a road, a cell away", () => {
    forEachLayout((_definition, layout) => {
      const open = [layout.square, ...layout.roads.map((road) => road.rect)];
      for (const building of layout.buildings) {
        const rect = villageBuildingRect(building);
        const [dx, dz] = villageFrontDirection(building.rotation);
        // Its door, on its front's middle line; two cells out from its front lies the square or a road
        const [x, z] =
          dz !== 0
            ? [building.x, (dz > 0 ? rect.max_z : rect.min_z) + 2 * dz]
            : [(dx > 0 ? rect.max_x : rect.min_x) + 2 * dx, building.z];
        expect(open.some((open_rect) => rectContainsCell(open_rect, x, z))).toBe(true);
        // ...and the spot a villager stands on before it is just in front of it
        const post = villageBuildingFrontPost(building);
        expect(rectContainsCell(rect, post.x - dx, post.z - dz)).toBe(true);
      }
    });
  });

  test("stands its stalls in the square facing in, and its centrepiece there too", () => {
    forEachLayout((_definition, layout) => {
      for (const stall of [layout.centrepiece, ...layout.stalls]) {
        const rect = villageBuildingRect(stall);
        expect(rect.min_x).toBeGreaterThanOrEqual(layout.square.min_x);
        expect(rect.max_x).toBeLessThanOrEqual(layout.square.max_x);
        expect(rect.min_z).toBeGreaterThanOrEqual(layout.square.min_z);
        expect(rect.max_z).toBeLessThanOrEqual(layout.square.max_z);
      }
    });
  });

  test("always has its elder, and the town every kind of villager and every landmark", () => {
    forEachLayout((definition, layout) => {
      expect(layout.residents.map((resident) => resident.npc_type_id)).toContain("village_elder");
      const kinds = new Set(layout.residents.map((resident) => resident.npc_type_id));
      expect(kinds.size).toBe(layout.residents.length);
      if (definition.structure_id === "town") {
        expect([...kinds].sort()).toEqual(definition.village.residents.map((r) => r.npc_type_id).sort());
        const built = new Set(layout.buildings.map((building) => building.prefab_id));
        for (const landmark of definition.village.landmarks) {
          expect(built.has(landmark)).toBe(true);
        }
        expect(layout.buildings.length).toBeGreaterThanOrEqual(12);
      } else {
        expect(layout.buildings.length).toBeGreaterThanOrEqual(3);
      }
    });
  });

  test("keeps its villagers, lamp posts and the town's spawn ground clear of every block", () => {
    forEachLayout((definition, layout, seed) => {
      const site = { seed, centre_x: 0, centre_z: 0, floor_y: 0 };
      const blocks = villageBlocks(definition, site);
      const solid = new Set(
        blocks.filter((block) => getBlockTypeDefinition(block.block_type).solid).map((block) => blockCellKey(...block.position)),
      );
      for (const resident of layout.residents) {
        for (let up = 0; up < 3; up++) {
          expect(solid.has(blockCellKey(resident.x, up, resident.z))).toBe(false);
        }
      }
      const clear = definition.village.keep_clear;
      if (clear) {
        for (const block of blocks) {
          expect(rectContainsCell(clear, block.position[0], block.position[2])).toBe(false);
        }
        for (const resident of layout.residents) {
          expect(rectContainsCell(clear, resident.x, resident.z)).toBe(false);
        }
      }
      // Every block inside the footprint, each cell once
      const footprint = villageSiteFootprint(definition, site);
      const cells = new Set<string>();
      for (const block of blocks) {
        expect(rectContainsCell(footprint, block.position[0], block.position[2])).toBe(true);
        const key = blockCellKey(...block.position);
        expect(cells.has(key)).toBe(false);
        cells.add(key);
      }
      // A lamp on every lamp post
      for (const [x, z] of layout.lamp_posts) {
        expect(blocks.some((block) => block.block_type === "LANTERN" && block.position[0] === x && block.position[2] === z)).toBe(true);
      }
    });
  });
});
