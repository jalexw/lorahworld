import { describe, expect, test } from "bun:test";
import { describeDungeonStatus } from "./dungeon-status";

describe("describeDungeonStatus", () => {
  test("names the dungeon and counts the fallen", () => {
    expect(
      describeDungeonStatus({
        dungeon_type_id: "old_crypt",
        monsters_total: 23,
        monsters_slain: 5,
        cleared: false,
      }),
    ).toEqual({
      title: "The Old Crypt",
      progress_label: "5 / 23 monsters slain · 18 remain",
      fraction: 5 / 23,
      cleared: false,
    });
    expect(
      describeDungeonStatus({ dungeon_type_id: "catacombs", monsters_total: 4, monsters_slain: 3, cleared: false })
        .progress_label,
    ).toBe("3 / 4 monsters slain · 1 remains");
  });

  test("says the way out is open once cleared", () => {
    expect(
      describeDungeonStatus({ dungeon_type_id: "catacombs", monsters_total: 12, monsters_slain: 12, cleared: true }),
    ).toEqual({
      title: "The Catacombs",
      progress_label: "Cleared — the rift out has opened",
      fraction: 1,
      cleared: true,
    });
  });

  test("never shows more slain than there are, nor divides by nothing", () => {
    const view = describeDungeonStatus({
      dungeon_type_id: "old_crypt",
      monsters_total: 0,
      monsters_slain: 3,
      cleared: false,
    });
    expect(view.fraction).toBe(0);
    expect(view.progress_label).toBe("0 / 0 monsters slain · 0 remain");
  });
});
