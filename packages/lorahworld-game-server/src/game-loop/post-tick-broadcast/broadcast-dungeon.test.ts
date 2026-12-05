import { describe, expect, test } from "bun:test";
import type { IDungeonProgressSummary } from "@lorahworld/common/Dungeons";
import { dungeonArrivalMessage } from "./broadcast-dungeon";

function status(extra: Partial<IDungeonProgressSummary>): IDungeonProgressSummary {
  return {
    objective_id: "slay_all",
    monsters_total: 3,
    monsters_slain: 0,
    targets_total: 3,
    targets_slain: 0,
    targets_remaining: ["slime", "slime", "skeleton"],
    cleared: false,
    ...extra,
  };
}

describe("dungeonArrivalMessage", () => {
  test("names the dungeon and what is left to do", () => {
    expect(dungeonArrivalMessage("barrow", status({}))).toBe(
      "You have entered The Barrow. Slay the 3 monsters lurking here to open the way out.",
    );
  });

  test("points a player into a cleared dungeon at the open rift", () => {
    expect(dungeonArrivalMessage("barrow", status({ cleared: true, targets_remaining: [] }))).toBe(
      "You have entered The Barrow. It has been cleared — the rift back out stands open.",
    );
  });
});
