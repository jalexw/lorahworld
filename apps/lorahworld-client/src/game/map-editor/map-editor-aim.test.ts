import { describe, expect, test } from "bun:test";
import { brushCenterOf, placeCellOf } from "./map-editor-aim";
import { buildPaletteGroups, paletteBlockMatches } from "./palette-view";
import { MAP_EDITOR_PALETTE_BLOCK_TYPES } from "@lorahworld/common/MapEditor";

describe("map editor aim", () => {
  test("strokes the brush round the ground point, or under the aimed block", () => {
    expect(brushCenterOf(null)).toBeNull();
    expect(
      brushCenterOf({ kind: "terrain", point: [3.25, 1.5, -2.75], place_cell: [3, 1, -3], distance: 4 }),
    ).toEqual([3.25, -2.75]);
    expect(
      brushCenterOf({ kind: "block", cell: [2, 5, -4], place_cell: [2, 6, -4], distance: 4 }),
    ).toEqual([2.5, -3.5]);
  });

  test("sets blocks and prefabs in the cell a placement would fill", () => {
    expect(placeCellOf({ kind: "block", cell: [2, 5, -4], place_cell: [2, 6, -4], distance: 4 })).toEqual([2, 6, -4]);
    expect(placeCellOf({ kind: "block", cell: [2, 5, -4], place_cell: null, distance: 0 })).toBeNull();
    expect(placeCellOf(null)).toBeNull();
  });
});

describe("the map editor's palette", () => {
  test("offers every placeable block once, grouped by material, with icons where an item places it", () => {
    const groups = buildPaletteGroups();
    const listed = groups.flatMap((group) => group.blocks.map((block) => block.block_type));
    expect([...listed].sort()).toEqual([...MAP_EDITOR_PALETTE_BLOCK_TYPES].sort());
    expect(listed).not.toContain("DUNGEON_PORTAL");
    expect(listed).toContain("GRASS_BLOCK");
    const planks = groups.flatMap((group) => group.blocks).find((block) => block.block_type === "OAK_PLANKS");
    expect(planks).toMatchObject({ icon_path: "/items/oak_planks.png", display_name: "Oak Planks" });
    const turf = groups.flatMap((group) => group.blocks).find((block) => block.block_type === "GRASS_BLOCK");
    expect(turf?.icon_path).toBeNull();
    expect(groups.map((group) => group.label)).toEqual(["Earth", "Stone", "Wood", "Plants"]);
  });

  test("searches by name or id", () => {
    const [planks] = buildPaletteGroups(["OAK_PLANKS"]).flatMap((group) => group.blocks);
    expect(paletteBlockMatches(planks!, "")).toBeTrue();
    expect(paletteBlockMatches(planks!, "PLANK")).toBeTrue();
    expect(paletteBlockMatches(planks!, "oak planks")).toBeTrue();
    expect(paletteBlockMatches(planks!, "stone")).toBeFalse();
  });
});
