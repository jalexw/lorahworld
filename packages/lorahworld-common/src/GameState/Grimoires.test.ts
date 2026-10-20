// Grimoires: the books advanced spells are learned from — the skill point
// only goes in while the book is carried, it is not used up, and the books
// turn up in the loot.

import { describe, expect, test } from "bun:test";
import {
  checkSkillPointSpend,
  findSkillTaughtByGrimoire,
  getExperienceForSkillLevel,
  getSkillDefinition,
  getSkillGrimoire,
  listGrimoireSkills,
  skillIds,
} from "@/SkillTrees";
import { getItemTypeDefinition } from "@/Inventory/item-type-registry";
import { GRIMOIRE_ITEM_TYPE_IDS } from "@/Inventory/grimoire-item-types";
import { listItemTypeDefinitions } from "@/Inventory/item-type-registry";
import { lootTableIds, rollLootStacks } from "@/Structures/loot";
import { createSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";
import { listDungeonTypeDefinitions } from "@/Dungeons/dungeons/registry";
import { giveInventoryItem } from "@/tests/giveInventoryItem";
import { addMagicPlayer, magicBuilder } from "@/tests/magic-test-world";

describe("the grimoires", () => {
  test("every grimoire teaches exactly one ability skill, and every such skill names a grimoire", () => {
    for (const item_type_id of GRIMOIRE_ITEM_TYPE_IDS) {
      const definition = getItemTypeDefinition(item_type_id);
      expect(definition.use_action).toEqual({ kind: "study" });
      expect(definition.max_stack_size).toBe(1);
      const skill = findSkillTaughtByGrimoire(item_type_id);
      expect(skill).not.toBeNull();
      expect(skill!.ability.kind).toBe("spell");
    }
    const taught = listGrimoireSkills().map((skill) => skill.grimoire);
    expect(new Set(taught).size).toBe(taught.length);
    expect([...taught].sort()).toEqual([...GRIMOIRE_ITEM_TYPE_IDS].sort());
    // Only study items are grimoires
    for (const item of listItemTypeDefinitions()) {
      expect(item.use_action?.kind === "study").toBe(findSkillTaughtByGrimoire(item.item_type_id) !== null);
    }
  });

  test("grimoire spells are advanced: deep in their tree, and the deepest row is always one", () => {
    for (const skill of listGrimoireSkills()) {
      const tiers = skillIds
        .map((skill_id) => getSkillDefinition(skill_id))
        .filter((other) => other.tree_id === skill.tree_id)
        .map((other) => other.tier);
      expect(skill.tier).toBeGreaterThanOrEqual(3);
      expect(
        listGrimoireSkills().some(
          (other) => other.tree_id === skill.tree_id && other.tier === Math.max(...tiers),
        ),
      ).toBe(true);
    }
  });

  test("a grimoire skill is refused without its book — after every other reason — and learned with it", () => {
    const skill = getSkillDefinition("hellfire");
    expect(getSkillGrimoire(skill)).toBe("grimoire_hellfire");
    const progress = {
      experience: getExperienceForSkillLevel(12),
      ranks: { kindling: 3, smoldering_focus: 3, ember_volley: 1, meteor: 1, quickfire: 1 },
    };
    expect(checkSkillPointSpend("fire_magic", progress, "hellfire")).toEqual({
      ok: false,
      reason: "needs_grimoire",
    });
    expect(
      checkSkillPointSpend("fire_magic", progress, "hellfire", {
        hasItem: (item) => item === "grimoire_hellfire",
      }),
    ).toEqual({ ok: true });
    // Locked rows still read as locked, book or no book
    expect(
      checkSkillPointSpend("fire_magic", { ...progress, ranks: {} }, "hellfire", {
        hasItem: () => true,
      }),
    ).toEqual({ ok: false, reason: "tier_locked" });
  });

  test("in the world the point goes in only while the book is carried, and the book is kept", () => {
    const builder = magicBuilder();
    const uid = addMagicPlayer(builder);
    const state = builder.exportState();
    state.player_skills[uid] = {
      fire_magic: {
        experience: getExperienceForSkillLevel(12),
        ranks: { kindling: 3, smoldering_focus: 3, ember_volley: 1, meteor: 1, quickfire: 1 },
      },
    };
    const spend = {
      type: "spendSkillPoint" as const,
      uid,
      tree_id: "fire_magic" as const,
      skill_id: "hellfire" as const,
      timestamp: 1,
    };
    builder.applySpendSkillPoint(spend);
    expect(state.player_skills[uid]!.fire_magic!.ranks.hellfire).toBeUndefined();
    giveInventoryItem(state, uid, "grimoire_hellfire", 1, 9);
    builder.applySpendSkillPoint(spend);
    expect(state.player_skills[uid]!.fire_magic!.ranks.hellfire).toBe(1);
    expect(state.player_inventories[uid]!.slots[9]?.item_type_id).toBe("grimoire_hellfire");
  });
});

describe("grimoires in the loot", () => {
  const isGrimoire = (item_type_id: string): boolean =>
    (GRIMOIRE_ITEM_TYPE_IDS as readonly string[]).includes(item_type_id);

  test("every dungeon's hoard always holds a grimoire", () => {
    for (const dungeon of listDungeonTypeDefinitions()) {
      for (let seed = 1; seed <= 40; seed++) {
        const stacks = rollLootStacks(dungeon.hoard_loot, createSeededRandom(seed));
        expect(stacks.some((stack) => isGrimoire(stack.item_type_id))).toBe(true);
      }
    }
  });

  test("an abandoned castle's treasure holds a grimoire now and then — but not always", () => {
    let found = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const stacks = rollLootStacks("castle_treasure", createSeededRandom(seed));
      found += stacks.some((stack) => isGrimoire(stack.item_type_id)) ? 1 : 0;
    }
    expect(found).toBeGreaterThan(30);
    expect(found).toBeLessThan(120);
  });

  test("every grimoire can turn up in some loot table", () => {
    expect(lootTableIds).toContain("dungeon_hoard");
    const seen = new Set<string>();
    for (let seed = 1; seed <= 400; seed++) {
      for (const stack of rollLootStacks("dungeon_hoard", createSeededRandom(seed))) {
        seen.add(stack.item_type_id);
      }
    }
    for (const item_type_id of GRIMOIRE_ITEM_TYPE_IDS) {
      expect(seen.has(item_type_id)).toBe(true);
    }
  });
});
