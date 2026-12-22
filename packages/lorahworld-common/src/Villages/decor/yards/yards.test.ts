import { describe, expect, setDefaultTimeout, test } from "bun:test";
import { getBlockTypeDefinition, type BlockType } from "@/Blocks/BlockType";
import { blockFacingStep } from "@/Blocks/block-facing";
import { VILLAGE_TEST_TIMEOUT_MS, VILLAGE_TEST_KINDS, villageTestLayouts } from "@/tests/village-test-layouts";
import type { IVillageLayout, IVillageLot } from "../../VillageLayout";
import { villageBuildingRect, villageDoorstep } from "../../village-building";
import { villageCellKey, villagePlanCells } from "../../village-cells";
import { cellDistanceToRect, isBeforeVillageDoor, isNearVillager } from "../../village-queries";
import { decorateVillage } from "../decorate-village";
import type { IVillageLaidDecorBlock } from "../VillageDecor";
import {
  CLUTTER_KITS,
  CLUTTER_PIECES,
  YARD_BOUNDARIES_PASS,
  YARD_CLUTTER_PASS,
  YARD_GARDENS_PASS,
  isVillageHome,
  villageLotFrame,
} from ".";

const laidBy = (layout: IVillageLayout, { pass_id }: { pass_id: string }): IVillageLaidDecorBlock[] =>
  layout.decor.filter((block) => block.pass_id === pass_id);
const lotsOf = (layout: IVillageLayout): IVillageLot[] => [...layout.buildings, ...layout.plots];
const onGround = ({ dy }: IVillageLaidDecorBlock): boolean => dy === 0;

// Every test here walks a hundred and twenty villages and towns
setDefaultTimeout(VILLAGE_TEST_TIMEOUT_MS);

describe("a lot's frame", () => {
  test("puts the door at 0 and the building behind it, whichever way it is turned", () => {
    const turns = new Set<number>();
    for (const lot of villageTestLayouts().slice(0, 10).flatMap(({ layout }) => lotsOf(layout))) {
      const frame = villageLotFrame(lot);
      const step = villageDoorstep(lot);
      const rect = villageBuildingRect(lot);
      turns.add(lot.rotation);
      expect(frame.cell(0, 1)).toEqual([step.x, step.z]);
      expect(blockFacingStep(frame.facingOut(1))).toEqual([step.dx, step.dz]);
      for (const [along, out] of [[frame.from, 0], [frame.to, 0], [frame.from, 1 - frame.depth], [frame.to, 1 - frame.depth]] as const) {
        const [x, z] = frame.cell(along, out);
        expect([rect.min_x, rect.max_x]).toContain(x);
        expect([rect.min_z, rect.max_z]).toContain(z);
      }
      const [ax, az] = frame.cell(1, 1);
      expect(blockFacingStep(frame.facingAlong(1))).toEqual([ax - step.x, az - step.z]);
    }
    expect(turns.size).toBe(4);
  });
});

describe("yard boundaries", () => {
  test("bound yards outside the core, in the village's style, clear of every way and villager", () => {
    for (const { definition, layout } of villageTestLayouts()) {
      const cells = villagePlanCells(definition.village, layout);
      const { yard_boundary } = layout.style.palette;
      for (const { block_type, x, z, dy } of laidBy(layout, YARD_BOUNDARIES_PASS)) {
        expect([yard_boundary, "HEDGE"]).toContain(block_type);
        expect(dy).toBe(0);
        expect(["unbuilt", "pad"]).toContain(cells.usageAt(x, z));
        expect(isNearVillager(layout, x, z, 1)).toBe(false);
      }
      for (const lot of layout.buildings.filter(({ zone, kind }) => zone === "core" && kind === "frontage")) {
        const { x, z } = villageDoorstep(lot);
        expect(laidBy(layout, YARD_BOUNDARIES_PASS).some((block) => block.x === x && block.z === z)).toBe(false);
      }
    }
  });

  test("leave a gate where a footpath comes through the front fence, between two posts of it", () => {
    let gates = 0;
    for (const { layout } of villageTestLayouts()) {
      const fenced = new Set(laidBy(layout, YARD_BOUNDARIES_PASS).map(({ x, z }) => villageCellKey(x, z)));
      for (const lot of layout.buildings.filter((lot) => isVillageHome(lot) && lot.kind === "frontage")) {
        const { cell, street_row } = villageLotFrame(lot);
        const isFenced = (along: number): boolean => fenced.has(villageCellKey(...cell(along, street_row)));
        expect(isFenced(0)).toBe(false);
        gates += Number(isFenced(-1) && isFenced(1));
      }
    }
    expect(gates).toBeGreaterThan(200);
  });

  test("run on between neighbours, and never two side by side", () => {
    let shared = 0;
    for (const { layout } of villageTestLayouts()) {
      const fenced = new Set(laidBy(layout, YARD_BOUNDARIES_PASS).map(({ x, z }) => villageCellKey(x, z)));
      const has = (x: number, z: number): boolean => fenced.has(villageCellKey(x, z));
      for (const { x, z } of laidBy(layout, YARD_BOUNDARIES_PASS)) {
        // Three abreast and two deep is two lines
        expect([0, 1, 2].every((i) => has(x + i, z) && has(x + i, z + 1))).toBe(false);
        expect([0, 1, 2].every((i) => has(x, z + i) && has(x + 1, z + i))).toBe(false);
        // A line past the ground of any lot joins two of them
        shared += Number(layout.buildings.every((lot) => cellDistanceToRect(villageBuildingRect(lot), x, z) > 1));
      }
    }
    expect(shared).toBeGreaterThan(200);
  });
});

describe("yard gardens", () => {
  test("grow nothing solid but a tree's trunk, and its crown over head height", () => {
    let trees = 0;
    for (const { layout } of villageTestLayouts()) {
      const logs: BlockType[] = layout.style.palette.yards.trees.map(({ log }) => log);
      const leaves: BlockType[] = layout.style.palette.yards.trees.map((tree) => tree.leaves);
      for (const { block_type, x, z, dy } of laidBy(layout, YARD_GARDENS_PASS)) {
        if (getBlockTypeDefinition(block_type).solid) {
          expect(logs).toContain(block_type);
          expect(layout.buildings.some((lot) => isBeforeVillageDoor(lot, x, z, 2))).toBe(false);
          trees += Number(dy === 0);
        }
        if (leaves.includes(block_type)) {
          expect(dy).toBeGreaterThanOrEqual(3);
          expect(layout.buildings.every((lot) => cellDistanceToRect(villageBuildingRect(lot), x, z) > 1)).toBe(true);
        }
      }
    }
    expect(trees).toBeGreaterThan(50);
  });
});

describe("yard clutter", () => {
  test("stands against buildings that have it, clear of doors and villagers, at one level", () => {
    for (const { layout } of villageTestLayouts()) {
      for (const block of laidBy(layout, YARD_CLUTTER_PASS)) {
        const { block_type, x, z, facing, rest_x, rest_z } = block;
        const owners = lotsOf(layout).filter(
          (lot) =>
            cellDistanceToRect(villageBuildingRect(lot), x, z) === 1 &&
            cellDistanceToRect(villageBuildingRect(lot), rest_x!, rest_z!) === 1 &&
            CLUTTER_KITS[lot.prefab_id]?.some(({ pieces }) =>
              pieces.some((piece) => CLUTTER_PIECES[piece].blocks.some((entry) => entry.block_type === block_type)),
            ),
        );
        expect(owners.length).toBeGreaterThan(0);
        expect(lotsOf(layout).some((lot) => isBeforeVillageDoor(lot, x, z, 2))).toBe(false);
        expect(isNearVillager(layout, x, z, 1)).toBe(false);
        expect(facing !== undefined).toBe(getBlockTypeDefinition(block_type).orientable === true);
      }
    }
  });

  test("sits its chairs at their table", () => {
    let chairs = 0;
    for (const { layout } of villageTestLayouts()) {
      const blocks = laidBy(layout, YARD_CLUTTER_PASS).filter(onGround);
      for (const { x, z, facing } of blocks.filter(({ block_type }) => block_type === "OAK_CHAIR")) {
        const [dx, dz] = blockFacingStep(facing!);
        expect(blocks.some((other) => other.block_type === "OAK_TABLE" && other.x === x + dx && other.z === z + dz)).toBe(true);
        chairs++;
      }
    }
    expect(chairs).toBeGreaterThan(20);
  });
});

test("yards are the same each time, and different from village to village", () => {
  const { village: spec } = VILLAGE_TEST_KINDS[0]!;
  const [first, second] = [villageTestLayouts()[0]!, villageTestLayouts()[1]!];
  expect(decorateVillage(spec, first.layout, first.seed).decor).toEqual(first.layout.decor);
  expect(second.layout.decor).not.toEqual(first.layout.decor);
});
