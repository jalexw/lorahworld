import { describe, expect, test } from "bun:test";
import {
  DOCS_HOME_HREF,
  DOCS_NAVIGATION,
  DOCS_TOOL_LINKS,
  isDocsNavigationEntryActive,
  listDocsArticleEntries,
  type DocsNavigationEntry,
} from "./docs-navigation";

function entryForHref(href: string): DocsNavigationEntry {
  const entry: DocsNavigationEntry | undefined = DOCS_NAVIGATION.find(
    (candidate) => candidate.href === href,
  );
  if (!entry) {
    throw new Error(`No docs navigation entry for '${href}'!`);
  }
  return entry;
}

describe("DOCS_NAVIGATION", () => {
  test("covers the wiki's pages exactly once each", () => {
    const hrefs: string[] = DOCS_NAVIGATION.map((entry) => entry.href);
    expect(hrefs).toEqual([
      DOCS_HOME_HREF,
      "/docs/items",
      "/docs/spells",
      "/docs/effects",
      "/docs/stats",
      "/docs/skills",
      "/docs/farming",
      "/docs/fishing",
      "/docs/crafting",
      "/docs/mobs",
      "/docs/people",
      "/docs/quests",
      "/docs/structures",
      "/docs/dungeons",
      "/docs/terrain-generators",
      "/docs/atmospheres",
      "/docs/social",
      "/docs/chat-commands",
    ]);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  test("every entry lives under the docs route", () => {
    for (const entry of DOCS_NAVIGATION) {
      expect(entry.href.startsWith(DOCS_HOME_HREF)).toBe(true);
      expect(entry.label.length).toBeGreaterThan(0);
      expect(entry.description.length).toBeGreaterThan(0);
    }
  });

  test("article entries exclude the landing page", () => {
    expect(listDocsArticleEntries().map((entry) => entry.href)).toEqual([
      "/docs/items",
      "/docs/spells",
      "/docs/effects",
      "/docs/stats",
      "/docs/skills",
      "/docs/farming",
      "/docs/fishing",
      "/docs/crafting",
      "/docs/mobs",
      "/docs/people",
      "/docs/quests",
      "/docs/structures",
      "/docs/dungeons",
      "/docs/terrain-generators",
      "/docs/atmospheres",
      "/docs/social",
      "/docs/chat-commands",
    ]);
  });
});

describe("DOCS_TOOL_LINKS", () => {
  test("offers the offline character editor", () => {
    expect(DOCS_TOOL_LINKS.map((entry) => entry.href)).toEqual([
      "/offline-character-appearance-editor",
    ]);
  });

  test("every tool link leads out of the wiki and is described", () => {
    const pageHrefs: Set<string> = new Set(
      DOCS_NAVIGATION.map((entry) => entry.href),
    );
    for (const entry of DOCS_TOOL_LINKS) {
      expect(entry.href.startsWith("/")).toBe(true);
      expect(entry.href.startsWith(DOCS_HOME_HREF)).toBe(false);
      expect(pageHrefs.has(entry.href)).toBe(false);
      expect(entry.label.length).toBeGreaterThan(0);
      expect(entry.description.length).toBeGreaterThan(0);
    }
  });
});

describe("isDocsNavigationEntryActive", () => {
  const home = entryForHref(DOCS_HOME_HREF);
  const items = entryForHref("/docs/items");

  test("the landing page only matches itself", () => {
    expect(isDocsNavigationEntryActive(home, "/docs")).toBe(true);
    expect(isDocsNavigationEntryActive(home, "/docs/")).toBe(true);
    expect(isDocsNavigationEntryActive(home, "/docs/items")).toBe(false);
  });

  test("an article matches its own sub-routes", () => {
    expect(isDocsNavigationEntryActive(items, "/docs/items")).toBe(true);
    expect(isDocsNavigationEntryActive(items, "/docs/items/tree_stick")).toBe(
      true,
    );
    expect(isDocsNavigationEntryActive(items, "/docs/spells")).toBe(false);
  });
});
