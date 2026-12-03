import {
  Activity,
  BookOpen,
  CloudRain,
  Crosshair,
  DoorOpen,
  Fish,
  Flame,
  Hammer,
  Hourglass,
  Mountain,
  Palette,
  PawPrint,
  Smile,
  Sparkles,
  SquareSlash,
  Swords,
  Users,
  ScrollText,
  Wheat,
  type LucideIcon,
} from "lucide-react";

/**
 * One destination in the wiki's navigation: a wiki page (`DOCS_NAVIGATION`)
 * or a tool the wiki links out to (`DOCS_TOOL_LINKS`). The docs sidebar and
 * the wiki's landing page both render these lists, so adding a wiki page is
 * an entry here plus the route under `app/docs/`.
 */
export interface DocsNavigationEntry {
  readonly href: string;
  readonly label: string;
  /** One-line summary, shown under the link on the wiki's landing page. */
  readonly description: string;
  readonly icon: LucideIcon;
}

export const DOCS_HOME_HREF = "/docs" as const satisfies string;

export const DOCS_NAVIGATION: readonly DocsNavigationEntry[] = [
  {
    href: DOCS_HOME_HREF,
    label: "Overview",
    description: "What the wiki covers and where the numbers come from.",
    icon: BookOpen,
  },
  {
    href: "/docs/items",
    label: "Items",
    description:
      "Every item type that can sit in a hotbar slot, and what using it does.",
    icon: Swords,
  },
  {
    href: "/docs/spells",
    label: "Spells",
    description:
      "Every castable spell: mana cost, cooldown, how its projectile flies, the buffs it lays and the ground it strikes.",
    icon: Sparkles,
  },
  {
    href: "/docs/effects",
    label: "Status Effects",
    description:
      "Every buff a spell or potion lays on players and every debuff a spell lays on mobs: what each does, how strong, and which spells and potions lay it.",
    icon: Hourglass,
  },
  {
    href: "/docs/stats",
    label: "Stats",
    description:
      "Every character stat, what it starts at, and which numbers it scales.",
    icon: Activity,
  },
  {
    href: "/docs/skills",
    label: "Skills",
    description:
      "Every skill tree — archery first — how it levels, and the skills its points buy.",
    icon: Crosshair,
  },
  {
    href: "/docs/farming",
    label: "Farming",
    description:
      "Tilling, sowing and harvesting: every crop and bee hive, how fast it grows, and what speeds it up.",
    icon: Wheat,
  },
  {
    href: "/docs/fishing",
    label: "Fishing",
    description:
      "Swimming in deep water and fishing in it: casting a line, what bites in shallow, deep, cold and night-time water, and the treasure a lucky line brings up.",
    icon: Fish,
  },
  {
    href: "/docs/crafting",
    label: "Crafting",
    description:
      "Every recipe — by hand, at a workbench, over a campfire or brewed at an alchemy table — the stations, and every potion and what it does.",
    icon: Hammer,
  },
  {
    href: "/docs/mobs",
    label: "Mobs",
    description:
      "Every creature that spawns in the world, in 3D, with the stats it fights you with.",
    icon: PawPrint,
  },
  {
    href: "/docs/people",
    label: "People",
    description:
      "The people you meet — the scout, the elder, the quartermaster and the seer of Hollowmere, and the villagers of every village — what they wear, what they give and how to talk to them.",
    icon: Users,
  },
  {
    href: "/docs/quests",
    label: "Quests",
    description:
      "The work the villagers give — monsters to hunt, harvests to bring in, rifts to close — who gives each, what it asks and what it pays.",
    icon: ScrollText,
  },
  {
    href: "/docs/structures",
    label: "Structures",
    description:
      "The villages and the spawn town, the goblin camps, wizard totems and abandoned castles scattered across the world, who lives in or guards them, the loot they hold, and where they stand.",
    icon: Flame,
  },
  {
    href: "/docs/dungeons",
    label: "Dungeons",
    description:
      "The rifts that tear open in the overworld, the monster-filled dungeons behind them, how to fight your way back out, and the hoard you leave with.",
    icon: DoorOpen,
  },
  {
    href: "/docs/terrain-generators",
    label: "Terrain Generators",
    description:
      "Every way a world's landscape can be rolled, from the flat legacy plains to biomes.",
    icon: Mountain,
  },
  {
    href: "/docs/atmospheres",
    label: "Atmospheres",
    description:
      "Every atmosphere a world can have — open sky with weather, or a dark cavern — and the weather that rolls through it.",
    icon: CloudRain,
  },
  {
    href: "/docs/social",
    label: "Social",
    description:
      "Forming a party, whispering to another player, seeing who is online and where, and the emotes you can act out for everyone around you.",
    icon: Smile,
  },
  {
    href: "/docs/chat-commands",
    label: "Chat Commands",
    description:
      "Every slash command you can type into the chat, and which ones only admins can run.",
    icon: SquareSlash,
  },
];

/**
 * Pages outside the wiki that every wiki page links out to. Like the wiki
 * itself these need neither an account nor a game server, so they are offered
 * to a reader who has not signed in.
 */
export const DOCS_TOOL_LINKS: readonly DocsNavigationEntry[] = [
  {
    href: "/offline-character-appearance-editor",
    label: "Character Editor",
    description:
      "Design a character's appearance in 3D without signing in, and carry it out as JSON.",
    icon: Palette,
  },
];

/** The wiki pages other than the landing page itself. */
export function listDocsArticleEntries(): readonly DocsNavigationEntry[] {
  return DOCS_NAVIGATION.filter((entry) => entry.href !== DOCS_HOME_HREF);
}

/**
 * Whether a sidebar link should render as the current page. The landing page
 * only matches exactly; article pages also match their sub-routes.
 */
export function isDocsNavigationEntryActive(
  entry: DocsNavigationEntry,
  pathname: string,
): boolean {
  if (entry.href === DOCS_HOME_HREF) {
    return pathname === DOCS_HOME_HREF || pathname === `${DOCS_HOME_HREF}/`;
  }
  return pathname === entry.href || pathname.startsWith(`${entry.href}/`);
}
