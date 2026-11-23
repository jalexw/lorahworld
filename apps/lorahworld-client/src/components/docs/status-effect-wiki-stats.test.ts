import { describe, expect, test } from "bun:test";
import { getSpellDefinition } from "@lorahworld/common/Combat";
import {
  getStatusEffectDefinition,
  listStatusEffectDefinitions,
} from "@lorahworld/common/StatusEffects";
import { POTIONS, listPotionsLayingEffect } from "@lorahworld/common/Potions";
import { formatSeconds } from "./stat-formatting";
import {
  buildStatusEffectWikiStats,
  describePotionGrantOf,
  describeStatusEffectGrant,
  describeStatusEffectGrants,
  listSpellStatusGrants,
  listSpellsLayingStatusEffect,
  STATUS_EFFECTS_WIKI_HREF,
  statusEffectWikiAnchorId,
  statusEffectWikiHref,
} from "./status-effect-wiki-stats";
import type { WikiStat } from "./wiki-stat-list";

function statValue(stats: readonly WikiStat[], label: string): unknown {
  const stat = stats.find((candidate) => candidate.label === label);
  if (!stat) {
    throw new Error(`No stat labelled '${label}'!`);
  }
  return stat.value;
}

describe("status effect anchors", () => {
  test("every effect has an anchor on the status effects page", () => {
    expect(STATUS_EFFECTS_WIKI_HREF).toBe("/docs/effects");
    expect(statusEffectWikiAnchorId("water_walking")).toBe("effect-water_walking");
    expect(statusEffectWikiHref("bound")).toBe("/docs/effects#effect-bound");
  });
});

describe("describeStatusEffectGrant", () => {
  test("names the effect, its strength in the effect's own format and how long", () => {
    expect(describeStatusEffectGrant({ effect_id: "haste", duration_seconds: 15, magnitude: 0.35 })).toBe(
      "Haste +35% for 15s",
    );
    expect(describeStatusEffectGrant({ effect_id: "chilled", duration_seconds: 2.5, magnitude: 0.45 })).toBe(
      "Chilled -45% for 2.5s",
    );
    expect(describeStatusEffectGrant({ effect_id: "burning", duration_seconds: 4, magnitude: 6 })).toBe(
      "Burning 6/s for 4s",
    );
    // An on/off effect has no strength; a grant without one lays the default
    expect(describeStatusEffectGrant({ effect_id: "water_walking", duration_seconds: 30 })).toBe(
      "Water Walking for 30s",
    );
    expect(describeStatusEffectGrant({ effect_id: "barrier", duration_seconds: 10 })).toBe(
      `Barrier ${getStatusEffectDefinition("barrier").magnitude?.default} for 10s`,
    );
  });

  test("several grants read as one line", () => {
    const blessing = getSpellDefinition("wayfarers_blessing");
    expect(describeStatusEffectGrants(listSpellStatusGrants(blessing))).toBe(
      "Haste +30% for 45s, Water Walking for 45s, Featherfall +30% for 45s",
    );
  });
});

describe("listSpellStatusGrants", () => {
  test("finds the grants of every effect kind that lays one", () => {
    // A self-buff, a party buff, an area strike's debuff, a projectile's
    // debuff rider and a buffing orb
    expect(listSpellStatusGrants(getSpellDefinition("inner_fire")).map((g) => g.effect_id)).toEqual([
      "empowered",
    ]);
    expect(listSpellStatusGrants(getSpellDefinition("water_walking")).map((g) => g.effect_id)).toEqual([
      "water_walking",
    ]);
    expect(listSpellStatusGrants(getSpellDefinition("hellfire")).map((g) => g.effect_id)).toEqual([
      "burning",
    ]);
    expect(listSpellStatusGrants(getSpellDefinition("ice_shard")).map((g) => g.effect_id)).toEqual([
      "chilled",
    ]);
    expect(listSpellStatusGrants(getSpellDefinition("boon")).map((g) => g.effect_id)).toEqual([
      "haste",
    ]);
    // A breath's, a lingering zone's, a barrage's projectiles' and a
    // gravity well's
    expect(listSpellStatusGrants(getSpellDefinition("dragons_breath")).map((g) => g.effect_id)).toEqual([
      "burning",
    ]);
    expect(listSpellStatusGrants(getSpellDefinition("quicksand")).map((g) => g.effect_id)).toEqual([
      "mired",
    ]);
    expect(listSpellStatusGrants(getSpellDefinition("hailstorm")).map((g) => g.effect_id)).toEqual([
      "chilled",
    ]);
    expect(listSpellStatusGrants(getSpellDefinition("gravity_well")).map((g) => g.effect_id)).toEqual([
      "bound",
    ]);
    // Healing and plain damage lay nothing — a healing zone, a plain
    // barrage and a storm step neither
    expect(listSpellStatusGrants(getSpellDefinition("sanctuary"))).toEqual([]);
    expect(listSpellStatusGrants(getSpellDefinition("fireball"))).toEqual([]);
    expect(listSpellStatusGrants(getSpellDefinition("healing_orb"))).toEqual([]);
    expect(listSpellStatusGrants(getSpellDefinition("sacred_grove"))).toEqual([]);
    expect(listSpellStatusGrants(getSpellDefinition("starfall"))).toEqual([]);
    expect(listSpellStatusGrants(getSpellDefinition("storm_step"))).toEqual([]);
  });

  test("the spells laying an effect come in registry order", () => {
    expect(listSpellsLayingStatusEffect("haste").map((spell) => spell.spell_id)).toEqual([
      "boon",
      "haste",
      "wayfarers_blessing",
      "battle_hymn",
    ]);
    expect(listSpellsLayingStatusEffect("bound").map((spell) => spell.spell_id)).toEqual([
      "waldgose",
      "sorganeil",
      "judradjim",
      "glacial_prison",
      "repulse",
      "gravity_well",
      "entangling_roots",
    ]);
    expect(listSpellsLayingStatusEffect("mired").map((spell) => spell.spell_id)).toEqual([
      "fissure",
      "quicksand",
    ]);
    expect(listSpellsLayingStatusEffect("burning").map((spell) => spell.spell_id)).toEqual([
      "hellfire",
      "dragons_breath",
      "wildfire",
    ]);
  });
});

describe("buildStatusEffectWikiStats", () => {
  test("every effect documents its target, strength and the spells and potions that lay it", () => {
    for (const definition of listStatusEffectDefinitions()) {
      const stats = buildStatusEffectWikiStats(definition);
      const labels = stats.map((stat) => stat.label);
      const brewed: boolean = listPotionsLayingEffect(definition.effect_id).length > 0;
      expect(labels).toEqual([
        "Laid on",
        definition.magnitude ? definition.magnitude.label : "Strength",
        "Laid by",
        ...(brewed ? ["Brewed into"] : []),
      ]);
      expect(statValue(stats, "Laid on")).toBe(definition.target === "player" ? "Players" : "Mobs");
      // Every effect is laid by some spell or potion
      expect(statValue(stats, "Laid by")).not.toBe("No spell yet");
    }
  });

  test("a potion-only effect says so, and every potion's effect names the potion", () => {
    const breathing = buildStatusEffectWikiStats(getStatusEffectDefinition("water_breathing"));
    expect(statValue(breathing, "Laid by")).toBe("No spell — only a potion");
    const potion = POTIONS.water_breathing;
    expect(statValue(breathing, "Brewed into")).toBe(
      `${potion.display_name} (${formatSeconds(potion.effects[0]!.duration_seconds)})`,
    );
    const might = POTIONS.might;
    expect(describePotionGrantOf(might, "empowered")).toBe(
      `${might.display_name} (+${Math.round(might.effects[0]!.magnitude! * 100)}%, ${formatSeconds(might.effects[0]!.duration_seconds)})`,
    );
  });

  test("a barrier quotes the damage it absorbs and the spell that raises it", () => {
    const stats = buildStatusEffectWikiStats(getStatusEffectDefinition("barrier"));
    expect(statValue(stats, "Damage absorbed")).toBe("40");
    expect(statValue(stats, "Laid by")).toBe("Defensive Magic (40, 10s)");
    const walking = buildStatusEffectWikiStats(getStatusEffectDefinition("water_walking"));
    expect(statValue(walking, "Strength")).toBe("On or off");
    expect(statValue(walking, "Laid by")).toBe("Water Walking (30s), Wayfarer's Blessing (45s)");
  });

  test("mired quotes how much it slows and the breath and the zone that lay it", () => {
    const mired = buildStatusEffectWikiStats(getStatusEffectDefinition("mired"));
    expect(statValue(mired, "Laid on")).toBe("Mobs");
    expect(statValue(mired, "Movement speed")).toBe("-50%");
    expect(statValue(mired, "Laid by")).toBe("Fissure (-50%, 2.5s), Quicksand (-65%, 1.5s)");
    // A barrage's riders reach the effect's entry too
    expect(String(statValue(buildStatusEffectWikiStats(getStatusEffectDefinition("chilled")), "Laid by"))).toEndWith(
      "Tidal Wave (-40%, 3s), Hailstorm (-40%, 2s)",
    );
  });
});
