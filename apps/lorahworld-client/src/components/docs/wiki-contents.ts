// wiki-contents.ts
//
// The model behind a wiki article's "On this page" index: the article's
// entries split into titled sections (each with its own anchor), and the
// contents card's rows of links derived from those same sections, so the
// index and the headings it jumps to can never disagree.

import type { IWikiLink } from "./farming-wiki-links";

/** Anchor id of every article's "On this page" card; each section links back to it. */
export const WIKI_CONTENTS_ANCHOR = "contents" as const satisfies string;

/** A link to an anchor on the page being read. */
export function inPageWikiHref(anchor_id: string): string {
  return `#${anchor_id}`;
}

/**
 * A wiki link narrowed to its anchor, for the index of the page it points
 * into: "/docs/crafting#recipe-glass-flask" → "#recipe-glass-flask".
 */
export function inPageWikiLink(link: IWikiLink): IWikiLink {
  const hash: number = link.href.indexOf("#");
  return hash < 0 ? link : { ...link, href: link.href.slice(hash) };
}

/** One titled section of an article and the entries it holds, in page order. */
export interface IWikiSection<T> {
  anchor_id: string;
  title: string;
  entries: readonly T[];
}

/** One row of the contents card: a section's title (linked to it) and a link to each of its entries. */
export interface IWikiContentsGroup {
  title: string;
  /** Where the title links to. */
  href: string;
  links: readonly IWikiLink[];
}

/**
 * Splits entries into sections by key, in the keys' order and each keeping
 * the entries' order, leaving out the keys no entry has.
 */
export function groupWikiEntries<T, K extends string>(
  entries: readonly T[],
  keys: readonly K[],
  keyOf: (entry: T) => K,
): { key: K; entries: T[] }[] {
  return keys
    .map((key) => ({ key, entries: entries.filter((entry) => keyOf(entry) === key) }))
    .filter((group) => group.entries.length > 0);
}

/** A section's row of the contents card, each entry linked by `toLink`. */
export function wikiContentsGroup<T>(
  section: IWikiSection<T>,
  toLink: (entry: T) => IWikiLink,
): IWikiContentsGroup {
  return {
    title: section.title,
    href: inPageWikiHref(section.anchor_id),
    links: section.entries.map(toLink),
  };
}

/** A section's anchor id from its parts: ("spell-school", "fire_magic") → "spell-school-fire-magic". */
export function wikiSectionAnchorId(...parts: readonly string[]): string {
  return parts
    .join("-")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
