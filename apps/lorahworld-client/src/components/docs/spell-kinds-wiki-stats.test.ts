import { describe, expect, test } from "bun:test";
import {
  getSpellDefinition,
  listSpellDefinitions,
  listSpellStatusGrants as listCommonSpellStatusGrants,
} from "@lorahworld/common/Combat";
import {
  buildSpellWikiStats,
  describeSpellEffect,
  describeSpellPower,
  getSpellPowerKind,
  spellProjectileRange,
} from "./spell-wiki-stats";
import { listSpellStatusGrants } from "./status-effect-wiki-stats";
import { countSpellZonePulses } from "./spell-zone-wiki-stats";
import type { WikiStat } from "./wiki-stat-list";

function statValue(stats: readonly WikiStat[], label: string): unknown {
  const stat = stats.find((candidate) => candidate.label === label);
  if (!stat) {
    throw new Error(`No stat labelled '${label}' in ${stats.map((s) => s.label).join(", ")}!`);
  }
  return stat.value;
}

function statHint(stats: readonly WikiStat[], label: string): string {
  return String(stats.find((candidate) => candidate.label === label)?.hint);
}

function hasStat(stats: readonly WikiStat[], label: string): boolean {
  return stats.some((stat) => stat.label === label);
}

describe("breaths and waves (cone strikes)", () => {
  test("a cone says it strikes in front of you, how far and how wide, and what it lays and throws", () => {
    const wave = getSpellDefinition("tidal_wave");
    expect(describeSpellEffect(wave)).toBe("Strikes in a cone");
    expect(describeSpellPower(wave)).toEqual({ label: "Damage per mob", value: "20" });
    const stats = buildSpellWikiStats(wave);
    expect(statValue(stats, "Strikes")).toBe("In front of you");
    expect(statValue(stats, "Range")).toBe("8 units");
    expect(statValue(stats, "Cone width")).toBe("80°");
    expect(statHint(stats, "Cone width")).toContain("40° off the aim either way");
    expect(statValue(stats, "On every mob struck")).toBe("Chilled -40% for 3s");
    expect(statValue(stats, "Knockback")).toBe("4 units");
    // A narrow crack, and a breath that throws nothing back
    expect(statValue(buildSpellWikiStats(getSpellDefinition("fissure")), "Cone width")).toBe("18°");
    expect(statValue(buildSpellWikiStats(getSpellDefinition("fissure")), "On every mob struck")).toBe(
      "Mired -50% for 2.5s",
    );
    expect(hasStat(buildSpellWikiStats(getSpellDefinition("dragons_breath")), "Knockback")).toBe(false);
  });
});

describe("lingering zones", () => {
  test("a burning zone quotes its damage per pulse, where it is laid, how wide, how long and how often", () => {
    const wildfire = getSpellDefinition("wildfire");
    expect(describeSpellEffect(wildfire)).toBe("Damaging zone");
    expect(getSpellPowerKind(wildfire.effect)).toBe("damage");
    const stats = buildSpellWikiStats(wildfire);
    expect(statValue(stats, "Damage per pulse")).toBe("9");
    expect(statValue(stats, "Laid")).toBe("Where you aim");
    expect(statValue(stats, "Range")).toBe("24 units");
    expect(statValue(stats, "Zone radius")).toBe("3.5 units");
    expect(statValue(stats, "Lasts")).toBe("6s");
    expect(statValue(stats, "Pulses")).toBe("Every 1s");
    expect(statHint(stats, "Pulses")).toStartWith("6 pulses in all, the first the moment it is laid");
    expect(statValue(stats, "On every mob inside")).toBe("Burning 4/s for 2s");
  });

  test("a healing zone quotes its healing per pulse and trains by what it restores", () => {
    const grove = getSpellDefinition("sacred_grove");
    expect(describeSpellEffect(grove)).toBe("Healing zone");
    expect(getSpellPowerKind(grove.effect)).toBe("healing");
    const stats = buildSpellWikiStats(grove);
    expect(statValue(stats, "Healing per pulse, each")).toBe("6");
    expect(statHint(stats, "Zone radius")).toContain("Every living player standing this close");
    expect(statHint(stats, "Trains")).toStartWith("Every point it restores to a player is experience");
    expect(hasStat(stats, "On every mob inside")).toBe(false);
  });

  test("a zone pulses once at once, then every interval until its time is up", () => {
    expect(countSpellZonePulses({ duration_seconds: 8, pulse_seconds: 1 })).toBe(8);
    expect(countSpellZonePulses({ duration_seconds: 5, pulse_seconds: 2 })).toBe(3);
    expect(countSpellZonePulses({ duration_seconds: 6, pulse_seconds: 1.5 })).toBe(4);
    expect(countSpellZonePulses({ duration_seconds: 0.5, pulse_seconds: 1 })).toBe(1);
  });
});

describe("barrages from the sky", () => {
  test("a barrage quotes where it falls, how many, how widely, from how high, and its projectiles", () => {
    const hail = getSpellDefinition("hailstorm");
    expect(describeSpellEffect(hail)).toBe("Rains from the sky");
    expect(describeSpellPower(hail)).toEqual({ label: "Damage on hit", value: "10" });
    const stats = buildSpellWikiStats(hail);
    expect(statValue(stats, "Falls")).toBe("Where you aim");
    expect(statValue(stats, "Range")).toBe("30 units");
    expect(statValue(stats, "Projectiles")).toBe("12 from the sky");
    expect(statValue(stats, "Barrage radius")).toBe("4 units");
    expect(statValue(stats, "Falls from")).toBe("12–20 units up");
    expect(statValue(stats, "Projectile speed")).toBe("30 units/s");
    expect(statValue(stats, "Hit radius")).toBe("0.4 units");
    expect(statValue(stats, "On a mob struck")).toBe("Chilled -40% for 2s");
    // Plain falling stars lay nothing; a barrage launches no aimed projectile
    expect(hasStat(buildSpellWikiStats(getSpellDefinition("starfall")), "On a mob struck")).toBe(false);
    expect(statValue(buildSpellWikiStats(getSpellDefinition("starfall")), "Projectiles")).toBe("10 from the sky");
    expect(spellProjectileRange(getSpellDefinition("starfall"))).toBe(0);
  });
});

describe("pulls and storm steps", () => {
  test("a gravity well drags mobs in; a repulse throws them back", () => {
    const well = buildSpellWikiStats(getSpellDefinition("gravity_well"));
    expect(statValue(well, "Pull")).toBe("3.5 units");
    expect(statHint(well, "Pull")).toContain("never past it");
    expect(statValue(well, "On every mob struck")).toBe("Bound for 1.2s");
    expect(hasStat(well, "Knockback")).toBe(false);
    const repulse = buildSpellWikiStats(getSpellDefinition("repulse"));
    expect(statValue(repulse, "Knockback")).toBe("6 units");
    expect(hasStat(repulse, "Pull")).toBe(false);
  });

  test("a storm step quotes its damage and the path it strikes; a plain blink only its distance", () => {
    const step = getSpellDefinition("storm_step");
    expect(describeSpellEffect(step)).toBe("Teleport, striking its path");
    expect(getSpellPowerKind(step.effect)).toBe("damage");
    const stats = buildSpellWikiStats(step);
    expect(statValue(stats, "Damage per mob")).toBe("24");
    expect(statValue(stats, "Distance")).toBe("Up to 8 blocks");
    expect(statValue(stats, "Path radius")).toBe("1.6 units");
    expect(statHint(stats, "Trains")).toStartWith("Every point of damage it deals a mob is experience");
    const blink = getSpellDefinition("blink");
    expect(describeSpellEffect(blink)).toBe("Teleport");
    expect(describeSpellPower(blink)).toEqual({ label: "Distance", value: "Up to 9 blocks" });
    expect(hasStat(buildSpellWikiStats(blink), "Path radius")).toBe(false);
  });
});

describe("the effects a spell lays", () => {
  test("the wiki's list is the shared one, which walks every effect kind", () => {
    expect(listSpellStatusGrants).toBe(listCommonSpellStatusGrants);
    // Every spell of every kind is walked without falling through
    for (const spell of listSpellDefinitions()) {
      expect(Array.isArray(listSpellStatusGrants(spell))).toBe(true);
    }
  });
});
