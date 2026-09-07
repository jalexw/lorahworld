import {
  Activity,
  BookOpen,
  CloudRain,
  Mountain,
  PawPrint,
  Sparkles,
  Swords,
  type LucideIcon,
} from "lucide-react";

/**
 * One page of the in-client wiki. The docs sidebar and the wiki's landing
 * page both render this list, so adding a wiki page is an entry here plus the
 * route under `app/docs/`.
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
      "Every castable spell: mana cost, cooldown, and how its projectile flies.",
    icon: Sparkles,
  },
  {
    href: "/docs/stats",
    label: "Stats",
    description:
      "Every character stat, what it starts at, and which numbers it scales.",
    icon: Activity,
  },
  {
    href: "/docs/mobs",
    label: "Mobs",
    description:
      "Every creature that spawns in the world, in 3D, with the stats it fights you with.",
    icon: PawPrint,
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
