import { describe, expect, test } from "bun:test";
import {
  CHEST_CAPACITY,
  createWorldBlock,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import { createInventoryItem } from "@lorahworld/common/Inventory";
import type { ILogger } from "@lorahworld/common/ILogger";
import {
  worldBlockFromRow,
  worldBlockRowColumns,
  type ISelectedWorldBlockRow,
} from "./world-block-row-mapping";

function recordingLogger(): ILogger & { warnings: string[] } {
  const warnings: string[] = [];
  return {
    warnings,
    log: () => {},
    verbose: () => {},
    error: () => {},
    warn: (message: string) => warnings.push(message),
  };
}

/** The row a block is written as, read back the way node-postgres hands it over. */
function roundTrip(block: WorldBlockDefinition): ISelectedWorldBlockRow {
  const columns = worldBlockRowColumns(block);
  return {
    x: block.position[0],
    y: block.position[1],
    z: block.position[2],
    block_type: block.block_type,
    portal_destination: columns.portal_destination,
    growth_stage: columns.growth_stage,
    facing: columns.facing,
    contents: columns.contents === null ? null : JSON.parse(columns.contents),
  };
}

const row = (overrides: Partial<ISelectedWorldBlockRow>): ISelectedWorldBlockRow => ({
  x: 1,
  y: 2,
  z: 3,
  block_type: "DIRT",
  portal_destination: null,
  growth_stage: null,
  facing: null,
  contents: null,
  ...overrides,
});

describe("world block row mapping", () => {
  test("a loot chest round-trips its facing and contents", () => {
    const shirt = { ...createInventoryItem("cloth_shirt", 0, 1), color: "#aa3344" };
    const chest = createWorldBlock("CHEST", [4, 1, -2], {
      facing: "east",
      contents: [createInventoryItem("arrow", 0, 12), null, shirt],
    });
    const columns = worldBlockRowColumns(chest);
    expect(columns.facing).toBe("east");
    expect(typeof columns.contents).toBe("string");
    const logger = recordingLogger();
    expect(worldBlockFromRow(roundTrip(chest), "w", logger)).toEqual(chest);
    expect(logger.warnings).toEqual([]);
  });

  test("contents stored as a raw JSON string are read too", () => {
    const chest = createWorldBlock("CHEST", [0, 0, 0], {
      contents: [createInventoryItem("meat", 0, 3)],
    });
    const stored = { ...roundTrip(chest), contents: worldBlockRowColumns(chest).contents };
    expect(worldBlockFromRow(stored, "w")).toEqual(chest);
  });

  test("stairs round-trip their facing; plain blocks store neither column", () => {
    const stairs = createWorldBlock("STONE_STAIRS", [0, 5, 0], { facing: "north" });
    expect(worldBlockFromRow(roundTrip(stairs), "w")).toEqual(stairs);
    const dirt = createWorldBlock("DIRT", [0, 0, 0]);
    expect(worldBlockRowColumns(dirt)).toEqual({
      portal_destination: null,
      growth_stage: null,
      facing: null,
      contents: null,
    });
    const wheat = createWorldBlock("WHEAT", [0, 1, 0], { growth_stage: 3 });
    expect(worldBlockFromRow(roundTrip(wheat), "w")).toEqual(wheat);
  });

  test("corrupt contents load an empty chest with a warning", () => {
    const logger = recordingLogger();
    const corrupt = [
      [{ type: "item", item_type_id: "not_an_item", quantity: 1 }],
      "{not json",
      { slots: [] },
      new Array(CHEST_CAPACITY + 1).fill(null),
    ];
    for (const contents of corrupt) {
      const block = worldBlockFromRow(row({ block_type: "CHEST", contents }), "w", logger);
      expect(block?.contents).toHaveLength(CHEST_CAPACITY);
      expect(block?.contents?.every((slot) => slot === null)).toBeTrue();
    }
    expect(logger.warnings).toHaveLength(corrupt.length);
  });

  test("a chest saved without contents is empty, and a short list is padded", () => {
    const empty = worldBlockFromRow(row({ block_type: "CHEST" }), "w");
    expect(empty?.contents).toHaveLength(CHEST_CAPACITY);
    expect(empty?.facing).toBe("south");
    const arrows = createInventoryItem("arrow", 0, 4);
    const padded = worldBlockFromRow(row({ block_type: "CHEST", contents: [arrows] }), "w");
    expect(padded?.contents?.[0]).toEqual(arrows);
    expect(padded?.contents).toHaveLength(CHEST_CAPACITY);
  });

  test("an unknown facing is dropped with a warning; stray values on other types are ignored", () => {
    const logger = recordingLogger();
    expect(
      worldBlockFromRow(row({ block_type: "STONE_STAIRS", facing: "up" }), "w", logger)?.facing,
    ).toBe("south");
    expect(logger.warnings).toHaveLength(1);
    const stray = worldBlockFromRow(
      row({ facing: "north", contents: [], growth_stage: 2, portal_destination: "x" }),
      "w",
      logger,
    );
    expect(stray).toEqual(createWorldBlock("DIRT", [1, 2, 3]));
    expect(logger.warnings).toHaveLength(1);
  });

  test("a row of an unknown block type is skipped with a warning", () => {
    const logger = recordingLogger();
    expect(worldBlockFromRow(row({ block_type: "UNOBTAINIUM" }), "w", logger)).toBeNull();
    expect(logger.warnings).toHaveLength(1);
  });
});
