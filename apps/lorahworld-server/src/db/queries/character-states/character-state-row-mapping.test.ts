import { describe, expect, test } from "bun:test";
import { createEmptyInventorySlots } from "@lorahworld/common/Inventory";
import { createDefaultPlayerStats } from "@lorahworld/common/PlayerStats";
import type { IPlayerSpawnPoint } from "@lorahworld/common/player";
import type { IQuestLog } from "@lorahworld/common/Quests";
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

  test("reads the beds a character sleeps in, one per world, and none from a null column", () => {
    const spawn_points: IPlayerSpawnPoint[] = [
      { world_id: "default", cell: [4, 12, -3] },
      { world_id: "cozy-isle", cell: [0, 5, 0] },
    ];
    expect(characterStateFromRow(row({ spawn_points })).spawn_points).toEqual(spawn_points);
    expect(characterStateFromRow(row({ spawn_points: JSON.stringify(spawn_points) })).spawn_points).toEqual(
      spawn_points,
    );
    expect(characterStateFromRow(row({ spawn_points: null }))).not.toHaveProperty("spawn_points");
    expect(characterStateFromRow(row())).not.toHaveProperty("spawn_points");
  });

  test("reads a character's quest log, dropping quests no longer known, and none from a null column", () => {
    const quests: IQuestLog = {
      active: [{ quest_id: "slime_cull", progress: 2 }],
      completed: ["harvest_help"],
    };
    expect(characterStateFromRow(row({ quests })).quests).toEqual(quests);
    expect(characterStateFromRow(row({ quests: JSON.stringify(quests) })).quests).toEqual(quests);
    expect(
      characterStateFromRow(
        row({ quests: { active: [{ quest_id: "retired", progress: 1 }], completed: ["fish_supper"] } }),
      ).quests,
    ).toEqual({ active: [], completed: ["fish_supper"] });
    expect(characterStateFromRow(row({ quests: null }))).not.toHaveProperty("quests");
  });
});
