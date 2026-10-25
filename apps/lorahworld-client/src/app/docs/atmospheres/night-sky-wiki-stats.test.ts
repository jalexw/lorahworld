import { describe, expect, test } from "bun:test";
import {
  BLOOD_MOON_EVERY_FULL_MOONS,
  MOON_CYCLE_DAYS,
} from "@lorahworld/common/Atmosphere";
import { MAX_HOSTILE_MOBS_PER_WORLD } from "@lorahworld/common/Combat";
import {
  METEOR_SHOWER_NIGHTS_ONE_IN,
  METEOR_SHOWER_RATE_MULTIPLIER,
} from "@/game/world/atmosphere/night-sky/meteor-showers";
import {
  buildNightSkyWikiStats,
  describeMoonPhases,
  describeMoonlitMonsters,
} from "./night-sky-wiki-stats";

describe("the night sky's wiki stats", () => {
  const stats = buildNightSkyWikiStats();
  const stat = (label: string) => stats.find((entry) => entry.label === label);

  test("quote the moon's cycle and its phases in order", () => {
    expect(stat("Moon cycle")?.value).toBe(`${MOON_CYCLE_DAYS} in-game days`);
    expect(describeMoonPhases().startsWith("New moon → Waxing crescent")).toBeTrue();
    expect(describeMoonPhases()).toContain("Full moon");
    expect(stat("Blood moon")?.value).toContain(String(BLOOD_MOON_EVERY_FULL_MOONS));
  });

  test("say what the moon does to the monsters, from the spawner's own numbers", () => {
    expect(describeMoonlitMonsters(1)).toBe(
      `Up to ${MAX_HOSTILE_MOBS_PER_WORLD} monsters (usually ${MAX_HOSTILE_MOBS_PER_WORLD}), one every 4s`,
    );
    expect(stat("Monsters under a blood moon")?.value).toBe(describeMoonlitMonsters(2));
    expect(String(stat("Monsters under a blood moon")?.value)).toContain("Up to 20 monsters");
    expect(String(stat("Monsters under a full moon")?.value)).toContain("Up to 8 monsters");
  });

  test("document meteor showers and the aurora", () => {
    expect(stat("Meteor showers")?.value).toBe(`About one night in ${METEOR_SHOWER_NIGHTS_ONE_IN}`);
    expect(stat("Meteor showers")?.hint).toContain(`${METEOR_SHOWER_RATE_MULTIPLIER}×`);
    expect(stat("Aurora")?.value).toBe("Over snow and ice");
    expect(new Set(stats.map((entry) => entry.label)).size).toBe(stats.length);
  });
});
