import { describe, expect, test } from "bun:test";
import { getSpellDefinition, listSpellDefinitions } from "@lorahworld/common/Combat";
import {
  getItemTypeDefinition,
  GRIMOIRE_ITEM_TYPE_IDS,
  listItemTypeDefinitions,
  WAND_SPELL_FOCUS,
} from "@lorahworld/common/Inventory";
import {
  findSkillTaughtByGrimoire,
  getSkillDefinition,
  listGrimoireSkills,
  SKILL_EXPERIENCE_PER_ENCHANTMENT_SECOND,
} from "@lorahworld/common/SkillTrees";
import { getDungeonTypeDefinition } from "@lorahworld/common/Dungeons";
import {
  buildSpellWikiStats,
  describeSpellEffect,
  describeSpellPower,
  findSpellGrimoire,
} from "./spell-wiki-stats";
import { buildItemWikiStats, describeItemUseAction } from "./item-wiki-stats";
import { isGrimoireItem, listGrimoireWikiLinks } from "./grimoire-wiki-stats";
import { buildSkillWikiStats, describeSkillTreeLevels, skillTreeTrainingWikiLink } from "./skill-wiki-stats";
import {
  listDungeonHoardLootTables,
  listLootPickWikiEntries,
  lootTableItemChance,
  lootTableWikiHref,
} from "./loot-wiki-stats";
import { buildDungeonWikiStats } from "./dungeon-wiki-stats";
import { formatNumber, formatSeconds } from "./stat-formatting";
import type { WikiStat } from "./wiki-stat-list";

function statValue(stats: readonly WikiStat[], label: string): unknown {
  const stat = stats.find((candidate) => candidate.label === label);
  if (!stat) {
    throw new Error(`No stat labelled '${label}' in ${stats.map((s) => s.label).join(", ")}!`);
  }
  return stat.value;
}

function hasStat(stats: readonly WikiStat[], label: string): boolean {
  return stats.some((stat) => stat.label === label);
}

describe("spells of every effect kind", () => {
  test("every spell's and item's stat labels are unique (they key the list)", () => {
    for (const spell of listSpellDefinitions()) {
      const labels = buildSpellWikiStats(spell).map((stat) => stat.label);
      expect(new Set(labels).size).toBe(labels.length);
    }
    for (const item of listItemTypeDefinitions()) {
      const labels = buildItemWikiStats(item).map((stat) => stat.label);
      expect(new Set(labels).size).toBe(labels.length);
    }
  });

  test("a self-buff lists its effects, its target and its recast", () => {
    const spell = getSpellDefinition("inner_fire");
    expect(describeSpellEffect(spell)).toBe("Self-buff");
    expect(describeSpellPower(spell)).toEqual({ label: "Effects", value: "Empowered +25% for 12s" });
    const stats = buildSpellWikiStats(spell);
    expect(statValue(stats, "Target")).toBe("The caster");
    expect(statValue(stats, "Recast")).toBe(formatSeconds(spell.recast_seconds!));
    // A spell without a recast shows none
    expect(hasStat(buildSpellWikiStats(getSpellDefinition("fireball")), "Recast")).toBe(false);
  });

  test("a party buff and a party heal quote their aura", () => {
    const walking = getSpellDefinition("water_walking");
    expect(describeSpellEffect(walking)).toBe("Party buff");
    expect(statValue(buildSpellWikiStats(walking), "Effects on the party")).toBe("Water Walking for 30s");
    expect(statValue(buildSpellWikiStats(walking), "Aura radius")).toBe("6 units");
    const sanctuary = getSpellDefinition("sanctuary");
    expect(describeSpellEffect(sanctuary)).toBe("Party heal");
    expect(statValue(buildSpellWikiStats(sanctuary), "Healing over time, each")).toBe("60 over 8s");
    expect(statValue(buildSpellWikiStats(sanctuary), "Aura radius")).toBe("8 units");
  });

  test("an area strike says where it lands, how far and how wide, and what it lays", () => {
    const hellfire = buildSpellWikiStats(getSpellDefinition("hellfire"));
    expect(describeSpellEffect(getSpellDefinition("hellfire"))).toBe("Strikes where aimed");
    expect(statValue(hellfire, "Damage per mob")).toBe("55");
    expect(statValue(hellfire, "Strikes")).toBe("Where you aim");
    expect(statValue(hellfire, "Range")).toBe("32 units");
    expect(statValue(hellfire, "Strike radius")).toBe("3.5 units");
    expect(statValue(hellfire, "On every mob struck")).toBe("Burning 6/s for 4s");
    const quake = buildSpellWikiStats(getSpellDefinition("earthquake"));
    expect(describeSpellEffect(getSpellDefinition("earthquake"))).toBe("Strikes around the caster");
    expect(statValue(quake, "Strikes")).toBe("Around you");
    expect(hasStat(quake, "Range")).toBe(false);
  });

  test("a projectile lists the debuffs riding on it; a buffing orb flies through mobs", () => {
    const shard = buildSpellWikiStats(getSpellDefinition("ice_shard"));
    expect(statValue(shard, "On a mob struck")).toBe("Chilled -45% for 2.5s");
    expect(hasStat(buildSpellWikiStats(getSpellDefinition("fireball")), "On a mob struck")).toBe(false);
    const boon = getSpellDefinition("boon");
    expect(describeSpellEffect(boon)).toBe("Buffing projectile");
    const stats = buildSpellWikiStats(boon);
    expect(statValue(stats, "Effects on hit")).toBe("Haste +30% for 12s");
    expect(statValue(stats, "Passes through")).toBe("Mobs");
    expect(stats.find((stat) => stat.label === "Trains")?.hint).toContain(
      `${formatNumber(SKILL_EXPERIENCE_PER_ENCHANTMENT_SECOND)} experience per second`,
    );
  });

  test("a grimoire spell names its book; others have none", () => {
    expect(findSpellGrimoire("hellfire")?.item_type_id).toBe("grimoire_hellfire");
    expect(findSpellGrimoire("fireball")).toBeNull();
    expect(findSpellGrimoire("meteor")).toBeNull();
  });
});

describe("wands and staves", () => {
  test("a wand quotes its form and its spells as they come out through it", () => {
    const zoltraak = getSpellDefinition("zoltraak");
    const defensive = getSpellDefinition("defensive_magic");
    const stats = buildItemWikiStats(getItemTypeDefinition("mage_wand"));
    expect(statValue(stats, "Spell focus")).toBe("Wand");
    expect(statValue(stats, "Cast power")).toBe("80%");
    expect(statValue(stats, "Cast cooldowns")).toBe("70%");
    expect(statValue(stats, "Left click: Cooldown")).toBe(
      formatSeconds(zoltraak.cooldown_seconds * WAND_SPELL_FOCUS.cooldown_multiplier),
    );
    expect(statValue(stats, "Left click: Damage on hit")).toBe(
      formatNumber(14 * WAND_SPELL_FOCUS.power_multiplier),
    );
    expect(statValue(stats, "Right click: Recast")).toBe(
      formatSeconds(defensive.recast_seconds! * WAND_SPELL_FOCUS.cooldown_multiplier),
    );
    // The effects a spell lays are not softened by a wand
    expect(statValue(stats, "Right click: Effects")).toBe("Barrier 40 for 10s");
  });

  test("a staff casts its spells as their entries have them", () => {
    const stats = buildItemWikiStats(getItemTypeDefinition("fire_staff"));
    expect(statValue(stats, "Spell focus")).toBe("Staff");
    expect(hasStat(stats, "Cast power")).toBe(false);
    expect(statValue(stats, "Cooldown")).toBe(formatSeconds(getSpellDefinition("fireball").cooldown_seconds));
  });
});

describe("grimoires", () => {
  test("every grimoire teaches a skill, and every grimoire skill's book is a grimoire", () => {
    for (const item_type_id of GRIMOIRE_ITEM_TYPE_IDS) {
      expect(isGrimoireItem(item_type_id)).toBe(true);
      expect(describeItemUseAction(getItemTypeDefinition(item_type_id).use_action)).toBe("Grimoire");
    }
    for (const skill of listGrimoireSkills()) {
      expect(getItemTypeDefinition(skill.grimoire!).use_action?.kind).toBe("study");
    }
    expect(isGrimoireItem("fire_staff")).toBe(false);
  });

  test("a grimoire's entry names its spell, links it and its skill, and where it is found", () => {
    const book = getItemTypeDefinition("grimoire_hellfire");
    const skill = findSkillTaughtByGrimoire("grimoire_hellfire")!;
    const stats = buildItemWikiStats(book);
    expect(statValue(stats, "Teaches")).toBe(getSpellDefinition("hellfire").display_name);
    expect(statValue(stats, "Used up")).toBe("Never");
    expect(String(statValue(stats, "Found in"))).toContain("Castle Treasure Chest (3.5%)");
    expect(hasStat(stats, "Carried by")).toBe(true);
    expect(listGrimoireWikiLinks(book).map((link) => link.href)).toEqual([
      "/docs/spells#spell-hellfire",
      `/docs/skills#skill-${skill.skill_id}`,
    ]);
  });

  test("a grimoire skill says which book it is learned from", () => {
    const skill = findSkillTaughtByGrimoire("grimoire_sorganeil")!;
    expect(statValue(buildSkillWikiStats(skill), "Learned from")).toBe(
      getItemTypeDefinition("grimoire_sorganeil").display_name,
    );
    expect(hasStat(buildSkillWikiStats(getSkillDefinition("meteor")), "Learned from")).toBe(false);
  });
});

describe("loot picks and hoards", () => {
  test("a table's picks read as one of a kind, with their chance", () => {
    const picks = listLootPickWikiEntries("castle_treasure");
    expect(picks.map((pick) => [pick.label, pick.chance])).toEqual([
      ["A wand", "30%"],
      ["A grimoire", "35%"],
      ["A princess's finery", "30%"],
    ]);
    expect(picks[1]?.item_type_ids).toEqual(GRIMOIRE_ITEM_TYPE_IDS);
    expect(picks[1]?.hint).toStartWith(`One of ${GRIMOIRE_ITEM_TYPE_IDS.length}, at random:`);
  });

  test("an item's chance in a chest counts its entries and the picks that may give it", () => {
    expect(lootTableItemChance("castle_treasure", "iron_sword")).toBeCloseTo(0.45);
    expect(lootTableItemChance("castle_treasure", "grimoire_hellfire")).toBeCloseTo(0.035);
    // Two grimoire picks in a dungeon hoard: always one, sometimes a second
    expect(lootTableItemChance("dungeon_hoard", "grimoire_hellfire")).toBeCloseTo(1 - 0.9 * 0.98);
    expect(lootTableItemChance("castle_storeroom", "grimoire_hellfire")).toBe(0);
  });

  test("hoards are listed on the dungeons page, castle chests on the structures page", () => {
    expect(listDungeonHoardLootTables().sort()).toEqual(["demon_king_hoard", "dungeon_hoard"]);
    expect(lootTableWikiHref("dungeon_hoard")).toBe("/docs/dungeons#loot-table-dungeon-hoard");
    expect(lootTableWikiHref("castle_treasure")).toBe("/docs/structures#loot-table-castle-treasure");
    expect(statValue(buildDungeonWikiStats(getDungeonTypeDefinition("demon_castle")), "Hoard")).toBe(
      "The Demon King's Hoard",
    );
  });
});

describe("enchantment training", () => {
  test("the enchantment tree quotes its rate per second of buff and links the effects page", () => {
    const trained = describeSkillTreeLevels("enchantment").find((stat) => stat.label === "Trained by");
    expect(trained?.value).toBe(
      `${formatNumber(SKILL_EXPERIENCE_PER_ENCHANTMENT_SECOND)} per second of buff laid on a player`,
    );
    expect(skillTreeTrainingWikiLink("enchantment")?.href).toBe("/docs/effects");
  });
});
