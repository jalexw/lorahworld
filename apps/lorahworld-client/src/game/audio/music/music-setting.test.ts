import { describe, expect, test } from "bun:test";
import {
  isChangeOfPlace,
  musicBaseIntensity,
  resolveMusicSetting,
  type IMusicWorldContext,
} from "./music-setting";
import { MUSIC_TIER_THRESHOLDS } from "./music-intensity";

function place(overrides: Partial<IMusicWorldContext> = {}): IMusicWorldContext {
  return {
    in_world: true,
    atmosphere: "overworld",
    daylight: 1,
    in_tutorial: false,
    dungeon_type_id: null,
    dungeon_cleared: false,
    ...overrides,
  };
}

describe("the music's setting", () => {
  test("nothing plays before the world (and its clock) is known", () => {
    expect(resolveMusicSetting(place({ in_world: false }), null)).toBeNull();
  });

  test("the tutorial, a dungeon and the Demon King's Castle each have their own", () => {
    expect(resolveMusicSetting(place({ in_tutorial: true, daylight: 0 }), null)).toBe("tutorial");
    expect(resolveMusicSetting(place({ dungeon_type_id: "catacombs", atmosphere: "cavern" }), null)).toBe("dungeon");
    expect(resolveMusicSetting(place({ atmosphere: "cavern" }), null)).toBe("dungeon");
    expect(resolveMusicSetting(place({ dungeon_type_id: "demon_castle" }), null)).toBe("demon_castle");
  });

  test("the overworld turns to its night theme at dusk and back at dawn, holding through twilight", () => {
    expect(resolveMusicSetting(place({ daylight: 1 }), null)).toBe("overworld_day");
    expect(resolveMusicSetting(place({ daylight: 0 }), null)).toBe("overworld_night");
    expect(resolveMusicSetting(place({ daylight: 0.35 }), "overworld_day")).toBe("overworld_day");
    expect(resolveMusicSetting(place({ daylight: 0.35 }), "overworld_night")).toBe("overworld_night");
    expect(resolveMusicSetting(place({ daylight: 0.2 }), "overworld_day")).toBe("overworld_night");
    expect(resolveMusicSetting(place({ daylight: 0.5 }), "overworld_night")).toBe("overworld_day");
  });

  test("an uncleared dungeon keeps the music stirring; clearing it lets it rest", () => {
    expect(musicBaseIntensity("dungeon", place({ dungeon_type_id: "barrow" }))).toBeGreaterThan(MUSIC_TIER_THRESHOLDS.stirring.enter);
    expect(musicBaseIntensity("dungeon", place({ dungeon_type_id: "barrow" }))).toBeLessThan(MUSIC_TIER_THRESHOLDS.battle.enter);
    expect(musicBaseIntensity("dungeon", place({ dungeon_type_id: "barrow", dungeon_cleared: true }))).toBe(0);
    expect(musicBaseIntensity("overworld_day", place())).toBe(0);
  });

  test("day and night are a change of the hour; anything else a change of place", () => {
    expect(isChangeOfPlace("overworld_day", "overworld_night")).toBe(false);
    expect(isChangeOfPlace("overworld_day", "dungeon")).toBe(true);
    expect(isChangeOfPlace("tutorial", "overworld_day")).toBe(true);
  });
});
