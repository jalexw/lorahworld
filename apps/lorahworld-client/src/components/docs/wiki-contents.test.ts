import { describe, expect, test } from "bun:test";
import { listSpellDefinitions, listMobTypeDefinitions } from "@lorahworld/common/Combat";
import { listItemTypeDefinitions } from "@lorahworld/common/Inventory";
import { listCraftingRecipes } from "@lorahworld/common/Crafting";
import { listPotionDefinitions } from "@lorahworld/common/Potions";
import { listSkillTreeDefinitions, listSkillsInTree } from "@lorahworld/common/SkillTrees";
import {
  chatCommandContentsLink,
  chatCommandWikiAnchorId,
  getItemWikiCategoryId,
  groupWikiEntries,
  inPageWikiHref,
  inPageWikiLink,
  ITEM_WIKI_CATEGORIES,
  itemWikiAnchorId,
  listChatCommandWikiEntries,
  listChatCommandWikiSections,
  listCraftingWikiContents,
  listItemWikiSections,
  listMobWikiSections,
  listSkillWikiContents,
  listSpellWikiSections,
  mobWikiAnchorId,
  skillTreeWikiAnchorId,
  skillWikiAnchorId,
  spellWikiAnchorId,
  wikiContentsGroup,
  wikiSectionAnchorId,
  type IWikiSection,
} from "./index";

/** Every entry's id across a page's sections, in page order. */
function sectionIds<T>(sections: readonly IWikiSection<T>[], idOf: (entry: T) => string): string[] {
  return sections.flatMap((section) => section.entries.map(idOf));
}

/** A section's title, by the id of an entry in it. */
function sectionTitleOf<T>(
  sections: readonly IWikiSection<T>[],
  idOf: (entry: T) => string,
  id: string,
): string | undefined {
  return sections.find((section) => section.entries.some((entry) => idOf(entry) === id))?.title;
}

/** The section anchors and the entry anchors a page puts side by side, all different. */
function expectDistinctAnchors(anchors: readonly string[]): void {
  expect(new Set(anchors).size).toBe(anchors.length);
}

describe("wiki contents helpers", () => {
  test("groupWikiEntries keeps the keys' order and the entries', dropping empty keys", () => {
    const groups = groupWikiEntries(["b1", "a1", "b2", "c1"], ["c", "x", "b", "a"], (entry) => entry[0]!);
    expect(groups).toEqual([
      { key: "c", entries: ["c1"] },
      { key: "b", entries: ["b1", "b2"] },
      { key: "a", entries: ["a1"] },
    ]);
  });

  test("section anchors are lower-case and hyphenated", () => {
    expect(wikiSectionAnchorId("spell-school", "fire_magic")).toBe("spell-school-fire-magic");
    expect(wikiSectionAnchorId("Weather conditions")).toBe("weather-conditions");
  });

  test("in-page links keep only the anchor", () => {
    expect(inPageWikiHref("item-torch")).toBe("#item-torch");
    expect(inPageWikiLink({ href: "/docs/crafting#recipe-glass-flask", label: "Glass Flask" })).toEqual({
      href: "#recipe-glass-flask",
      label: "Glass Flask",
    });
    expect(inPageWikiLink({ href: "#potions", label: "Potions" }).href).toBe("#potions");
  });

  test("a section's contents row links its title and every entry", () => {
    const group = wikiContentsGroup(
      { anchor_id: "fruit", title: "Fruit", entries: ["apple", "pear"] },
      (entry) => ({ href: inPageWikiHref(entry), label: entry }),
    );
    expect(group).toEqual({
      title: "Fruit",
      href: "#fruit",
      links: [
        { href: "#apple", label: "apple" },
        { href: "#pear", label: "pear" },
      ],
    });
  });
});

describe("spells page sections", () => {
  const sections = listSpellWikiSections();

  test("file every spell once, under the school it trains", () => {
    const ids = sectionIds(sections, (spell) => spell.spell_id);
    expect([...ids].sort()).toEqual(listSpellDefinitions().map((spell) => spell.spell_id).sort());
    for (const section of sections) {
      expect(section.entries.every((spell) => spell.skill_tree_id === section.tree_id)).toBe(true);
    }
  });

  test("follow the skill tree registry's order", () => {
    const treeOrder = listSkillTreeDefinitions().map((tree) => tree.tree_id);
    const indices = sections.map((section) => treeOrder.indexOf(section.tree_id));
    expect(indices).toEqual([...indices].sort((a, b) => a - b));
    expect(sectionTitleOf(sections, (spell) => spell.spell_id, "fireball")).toBe("Fire Magic");
  });

  test("have anchors no spell entry uses", () => {
    expectDistinctAnchors([
      ...sections.map((section) => section.anchor_id),
      ...listSpellDefinitions().map((spell) => spellWikiAnchorId(spell.spell_id)),
    ]);
  });
});

describe("items page sections", () => {
  const sections = listItemWikiSections();
  const titleOf = (item_type_id: string) =>
    sectionTitleOf(sections, (item) => item.item_type_id, item_type_id);

  test("file every item once, under the first category it matches", () => {
    const ids = sectionIds(sections, (item) => item.item_type_id);
    expect([...ids].sort()).toEqual(listItemTypeDefinitions().map((item) => item.item_type_id).sort());
    for (const item of listItemTypeDefinitions()) {
      expect(ITEM_WIKI_CATEGORIES[getItemWikiCategoryId(item)].matches(item)).toBe(true);
    }
  });

  test("put each kind of item where a reader looks for it", () => {
    expect(titleOf("iron_sword")).toBe("Weapons");
    expect(titleOf("arrow")).toBe("Weapons");
    expect(titleOf("fire_staff")).toBe("Staves and wands");
    expect(titleOf("grimoire_hellfire")).toBe("Grimoires");
    expect(titleOf("straw_hat")).toBe("Clothing");
    expect(titleOf("berries")).toBe("Food");
    expect(titleOf("healing_potion")).toBe("Potions");
    expect(titleOf("hoe")).toBe("Tools and seeds");
    expect(titleOf("torch")).toBe("Tools and seeds");
    expect(titleOf("dirt_block")).toBe("Earth blocks");
    expect(titleOf("cobblestone")).toBe("Stone blocks");
    expect(titleOf("workbench")).toBe("Wood blocks");
    expect(titleOf("rose")).toBe("Foliage blocks");
    expect(titleOf("glass_flask")).toBe("Materials");
  });

  test("have anchors no item entry uses", () => {
    expectDistinctAnchors([
      ...sections.map((section) => section.anchor_id),
      ...listItemTypeDefinitions().map((item) => itemWikiAnchorId(item.item_type_id)),
    ]);
  });
});

describe("mobs page sections", () => {
  const sections = listMobWikiSections();
  const titleOf = (mob_type_id: string) =>
    sectionTitleOf(sections, (mob) => mob.mob_type_id, mob_type_id);

  test("file every mob once", () => {
    const ids = sectionIds(sections, (mob) => mob.mob_type_id);
    expect([...ids].sort()).toEqual(listMobTypeDefinitions().map((mob) => mob.mob_type_id).sort());
  });

  test("split monsters, animals and the dungeons' own", () => {
    expect(titleOf("slime")).toBe("Monsters");
    expect(titleOf("bear")).toBe("Monsters");
    expect(titleOf("deer")).toBe("Animals");
    expect(titleOf("demon_king")).toBe("Dungeon monsters");
    const animals = sections.find((section) => section.title === "Animals")!;
    expect(animals.entries.every((mob) => mob.temperament === "passive")).toBe(true);
  });

  test("have anchors no mob entry uses", () => {
    expectDistinctAnchors([
      ...sections.map((section) => section.anchor_id),
      ...listMobTypeDefinitions().map((mob) => mobWikiAnchorId(mob.mob_type_id)),
    ]);
  });
});

describe("skills page contents", () => {
  test("list every tree, linked to its section, and every skill in it", () => {
    const groups = listSkillWikiContents();
    expect(groups.map((group) => group.href).sort()).toEqual(
      listSkillTreeDefinitions().map((tree) => `#${skillTreeWikiAnchorId(tree.tree_id)}`).sort(),
    );
    const skillHrefs = groups.flatMap((group) => group.links.map((link) => link.href));
    expect([...skillHrefs].sort()).toEqual(
      listSkillTreeDefinitions()
        .flatMap((tree) => listSkillsInTree(tree.tree_id))
        .map((skill) => `#${skillWikiAnchorId(skill.skill_id)}`)
        .sort(),
    );
  });
});

describe("chat commands page sections", () => {
  test("list everyone's commands, then the admins', each once", () => {
    const entries = listChatCommandWikiEntries();
    const sections = listChatCommandWikiSections(entries);
    expect(sections.map((section) => section.audience)).toEqual(["everyone", "admins"]);
    expect(sections.flatMap((section) => section.entries).length).toBe(entries.length);
    expect(sections[1]!.entries.every((entry) => entry.adminOnly)).toBe(true);
  });

  test("link each command by its slash name", () => {
    const help = listChatCommandWikiEntries().find((entry) => entry.name === "help")!;
    expect(chatCommandContentsLink(help)).toEqual({
      href: `#${chatCommandWikiAnchorId("help")}`,
      label: "/help",
    });
  });
});

describe("crafting page contents", () => {
  const groups = listCraftingWikiContents();
  const hrefs = groups.flatMap((group) => [group.href, ...group.links.map((link) => link.href)]);

  test("link every recipe and every potion on the page itself", () => {
    expect(hrefs.every((href) => href.startsWith("#"))).toBe(true);
    const links = groups.flatMap((group) => group.links);
    expect(links.length).toBeGreaterThanOrEqual(listCraftingRecipes().length + listPotionDefinitions().length);
  });

  test("never link one anchor twice", () => {
    expectDistinctAnchors(hrefs);
  });
});
