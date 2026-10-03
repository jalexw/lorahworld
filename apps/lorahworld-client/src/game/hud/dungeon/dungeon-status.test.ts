import { describe, expect, test } from "bun:test";
import { describeDungeonStatus, type TDungeonStatusFields } from "./dungeon-status";

/** A dungeon to be emptied, its every monster a target. */
function slayAll(
  status: Pick<TDungeonStatusFields, "dungeon_type_id" | "monsters_total" | "monsters_slain" | "cleared">,
): TDungeonStatusFields {
  return {
    ...status,
    objective_id: "slay_all",
    targets_total: status.monsters_total,
    targets_slain: status.monsters_slain,
    targets_remaining: [],
  };
}

describe("describeDungeonStatus", () => {
  test("names the dungeon and counts the fallen", () => {
    expect(
      describeDungeonStatus(
        slayAll({ dungeon_type_id: "old_crypt", monsters_total: 23, monsters_slain: 5, cleared: false }),
      ),
    ).toEqual({
      title: "The Old Crypt",
      objective_label: null,
      progress_label: "5 / 23 monsters slain · 18 remain",
      fraction: 5 / 23,
      cleared: false,
    });
    expect(
      describeDungeonStatus(
        slayAll({ dungeon_type_id: "catacombs", monsters_total: 4, monsters_slain: 3, cleared: false }),
      ).progress_label,
    ).toBe("3 / 4 monsters slain · 1 remains");
  });

  test("says the way out is open once cleared", () => {
    expect(
      describeDungeonStatus(
        slayAll({ dungeon_type_id: "catacombs", monsters_total: 12, monsters_slain: 12, cleared: true }),
      ),
    ).toEqual({
      title: "The Catacombs",
      objective_label: null,
      progress_label: "Cleared — the rift out has opened",
      fraction: 1,
      cleared: true,
    });
  });

  test("never shows more slain than there are, nor divides by nothing", () => {
    const view = describeDungeonStatus(
      slayAll({ dungeon_type_id: "old_crypt", monsters_total: 0, monsters_slain: 3, cleared: false }),
    );
    expect(view.fraction).toBe(0);
    expect(view.progress_label).toBe("0 / 0 monsters slain · 0 remain");
  });

  test("a dungeon whose objective is its boss names him, and fills its bar only as bosses fall", () => {
    const status: TDungeonStatusFields = {
      dungeon_type_id: "demon_castle",
      monsters_total: 30,
      monsters_slain: 29,
      objective_id: "slay_bosses",
      targets_total: 1,
      targets_slain: 0,
      targets_remaining: ["demon_king"],
      cleared: false,
    };
    expect(describeDungeonStatus(status)).toEqual({
      title: "The Demon King's Castle",
      objective_label: "Slay the Demon King",
      progress_label: "29 / 30 monsters slain",
      fraction: 0,
      cleared: false,
    });
    expect(
      describeDungeonStatus({ ...status, targets_slain: 1, targets_remaining: [], cleared: true }).progress_label,
    ).toBe("Cleared — the rift out has opened");
  });
});
