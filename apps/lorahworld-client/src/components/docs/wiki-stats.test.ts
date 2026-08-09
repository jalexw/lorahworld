import { describe, expect, test } from "bun:test";
import {
  getMobTypeDefinition,
  getSpellDefinition,
  listMobTypeDefinitions,
  listSpellDefinitions,
  MELEE_ATTACK_DAMAGE,
  type MobTypeDefinition,
} from "@lorahworld/common/Combat";
import {
  getItemTypeDefinition,
  listItemTypeDefinitions,
} from "@lorahworld/common/Inventory";
import { buildItemWikiStats, describeItemUseAction } from "./item-wiki-stats";
import {
  buildSpellWikiStats,
  listItemTypesCastingSpell,
  spellProjectileRange,
} from "./spell-wiki-stats";
import {
  buildMobWikiStats,
  mobDamagePerSecond,
  mobSpawnShare,
  mobWikiAnchorId,
} from "./mob-wiki-stats";
import type { WikiStat } from "./wiki-stat-list";

function statValue(stats: readonly WikiStat[], label: string): unknown {
  const stat: WikiStat | undefined = stats.find(
    (candidate) => candidate.label === label,
  );
  if (!stat) {
    throw new Error(`No stat labelled '${label}'!`);
  }
  return stat.value;
}

describe("describeItemUseAction", () => {
  test("names the spell a focus casts", () => {
    expect(describeItemUseAction({ kind: "spell", spell_id: "fireball" })).toBe(
      "Casts Fireball",
    );
  });

  test("labels melee weapons and inert items", () => {
    expect(describeItemUseAction({ kind: "melee" })).toBe("Melee weapon");
    expect(describeItemUseAction(undefined)).toBe("No use action");
  });
});

describe("buildItemWikiStats", () => {
  test("a melee weapon shows the shared melee tuning", () => {
    const stats = buildItemWikiStats(getItemTypeDefinition("tree_stick"));
    expect(statValue(stats, "Damage per swing")).toBe(
      String(MELEE_ATTACK_DAMAGE),
    );
    expect(statValue(stats, "Swing arc")).toBe("120°");
  });

  test("a spell focus inherits the spell's cost and damage", () => {
    const spell = getSpellDefinition("fireball");
    const stats = buildItemWikiStats(getItemTypeDefinition("fire_staff"));
    expect(statValue(stats, "Mana cost")).toBe(String(spell.mana_cost));
    expect(statValue(stats, "Damage on hit")).toBe(
      String(spell.projectile.damage),
    );
  });

  test("every item type in the registry documents itself", () => {
    for (const definition of listItemTypeDefinitions()) {
      expect(describeItemUseAction(definition.use_action).length)
        .toBeGreaterThan(0);
      if (definition.use_action) {
        expect(buildItemWikiStats(definition).length).toBeGreaterThan(0);
      }
    }
  });
});

describe("spell wiki stats", () => {
  test("range is the projectile's speed over its whole lifetime", () => {
    const spell = getSpellDefinition("fireball");
    expect(spellProjectileRange(spell)).toBeCloseTo(
      spell.projectile.speed * spell.projectile.lifetime_seconds,
    );
    expect(statValue(buildSpellWikiStats(spell), "Range")).toBe("62.5 units");
  });

  test("every spell in the registry documents itself", () => {
    for (const spell of listSpellDefinitions()) {
      expect(buildSpellWikiStats(spell).length).toBeGreaterThan(0);
    }
  });

  test("casting items are found through their use action", () => {
    expect(
      listItemTypesCastingSpell("fireball").map((item) => item.item_type_id),
    ).toEqual(["fire_staff"]);
  });
});

describe("mob wiki stats", () => {
  test("a mob's stats come from its registry entry", () => {
    const imp: MobTypeDefinition = getMobTypeDefinition("imp");
    const stats: WikiStat[] = buildMobWikiStats(imp);
    expect(statValue(stats, "Health")).toBe(String(imp.max_health));
    expect(statValue(stats, "Attack damage")).toBe(String(imp.attack_damage));
    expect(statValue(stats, "Aggro radius")).toBe(`${imp.aggro_radius} units`);
    expect(statValue(stats, "Chase speed")).toBe(`${imp.move_speed} units/s`);
  });

  test("damage per second follows the attack cooldown", () => {
    const slime: MobTypeDefinition = getMobTypeDefinition("slime");
    expect(mobDamagePerSecond(slime)).toBeCloseTo(
      slime.attack_damage / slime.attack_cooldown_seconds,
    );
  });

  test("spawn shares are the registry's weights, and add up to everything", () => {
    const shares: number[] = listMobTypeDefinitions().map(mobSpawnShare);
    expect(shares.reduce((sum, share) => sum + share, 0)).toBeCloseTo(1);
    expect(mobSpawnShare(getMobTypeDefinition("slime"))).toBeCloseTo(0.7);
    expect(mobSpawnShare(getMobTypeDefinition("imp"))).toBeCloseTo(0.3);
  });

  test("every mob type in the registry documents itself", () => {
    for (const definition of listMobTypeDefinitions()) {
      expect(buildMobWikiStats(definition).length).toBeGreaterThan(0);
      expect(mobWikiAnchorId(definition.mob_type_id)).toBe(
        `mob-${definition.mob_type_id}`,
      );
    }
  });
});
