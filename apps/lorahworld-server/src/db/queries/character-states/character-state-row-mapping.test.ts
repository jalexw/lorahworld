import { describe, expect, test } from "bun:test";
import { createEmptyInventorySlots } from "@lorahworld/common/Inventory";
import { createDefaultPlayerStats } from "@lorahworld/common/PlayerStats";
import characterStateFromRow, { type ISelectedCharacterStateRow } from "./character-state-row-mapping";

function row(extra: Partial<ISelectedCharacterStateRow> = {}): ISelectedCharacterStateRow {
  return {
    character_id: "44444444-4444-4444-8444-444444444444",
    inventory: { slots: createEmptyInventorySlots() },
    stats: createDefaultPlayerStats(),
    equipment: null,
    skills: null,
    health: null,
    mana: null,
    world_id: null,
    position: null,
    ...extra,
  };
}

describe("characterStateFromRow", () => {
  test("reads the dungeons a character has cleared, as a JSON column or a raw string", () => {
    expect(characterStateFromRow(row({ dungeons_cleared: ["barrow", "old_crypt"] })).dungeons_cleared).toEqual([
      "old_crypt",
      "barrow",
    ]);
    expect(characterStateFromRow(row({ dungeons_cleared: '["catacombs"]' })).dungeons_cleared).toEqual(["catacombs"]);
  });

  test("reads none from a null column or a row from before it, and drops dungeons that are gone", () => {
    expect(characterStateFromRow(row({ dungeons_cleared: null }))).not.toHaveProperty("dungeons_cleared");
    expect(characterStateFromRow(row())).not.toHaveProperty("dungeons_cleared");
    expect(characterStateFromRow(row({ dungeons_cleared: ["sunken_temple", "barrow"] })).dungeons_cleared).toEqual([
      "barrow",
    ]);
  });
});
