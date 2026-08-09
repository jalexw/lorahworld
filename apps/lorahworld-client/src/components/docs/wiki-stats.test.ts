import { describe, expect, test } from "bun:test";
import {
  getSpellDefinition,
  listSpellDefinitions,
  MELEE_ATTACK_DAMAGE,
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
