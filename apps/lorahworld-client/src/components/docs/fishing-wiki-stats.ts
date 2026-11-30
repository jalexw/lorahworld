// fishing-wiki-stats.ts
//
// What the wiki says about fishing (see @lorahworld/common/Fishing): the
// fishing rod's numbers on its item entry, where each catch bites — its
// share of what comes up in each kind of water —, the "Fished up" row on
// every item a line can bring up, and how the fishing tree is trained.
// Straight from the registries; the fishing page (`app/docs/fishing/`)
// lays them out.

import {
  FISHING_CAST_REACH,
  FISHING_COLD_WATER_RADIUS,
  FISHING_DEEP_WATER_DEPTH,
  FISHING_LINE_MAX_LENGTH,
  FISHING_MIN_WATER_DEPTH,
  FISH_BITE_MAX_WAIT_SECONDS,
  FISH_BITE_MIN_WAIT_SECONDS,
  FISH_BITE_RAIN_WAIT_MULTIPLIER,
  FISH_BITE_WINDOW_SECONDS,
  getFishingCatchShares,
  listFishingCatches,
  listFishingCatchesOf,
  type FishingCatchId,
  type IFishingCatchDefinition,
  type IFishingWater,
} from "@lorahworld/common/Fishing";
import type { ItemTypeId } from "@lorahworld/common/Inventory";
import type { WikiStat } from "./wiki-stat-list";
import { formatDistance, formatList, formatNumber, formatPercent, formatSeconds } from "./stat-formatting";

export const FISHING_WIKI_HREF = "/docs/fishing" as const satisfies string;

/** Anchors of the fishing page's sections and entries. */
export const FISHING_HOW_TO_WIKI_ANCHOR = "fishing-how-to" as const satisfies string;
export const FISHING_SWIMMING_WIKI_ANCHOR = "fishing-swimming" as const satisfies string;
export const FISHING_WATERS_WIKI_ANCHOR = "fishing-waters" as const satisfies string;
export const FISHING_CATCHES_WIKI_ANCHOR = "fishing-catches" as const satisfies string;

export function fishingCatchWikiAnchorId(catch_id: FishingCatchId): string {
  return `catch-${catch_id.replace(/_/g, "-")}`;
}

/** The kinds of water the wiki quotes shares in, and what it calls them. */
export interface IFishingWikiWater {
  label: string;
  water: IFishingWater;
}

export const FISHING_WIKI_WATERS: readonly IFishingWikiWater[] = [
  { label: "Shallows", water: { depth: 1.5, climate: "mild", time: "day", raining: false } },
  { label: "Deep water", water: { depth: 6, climate: "mild", time: "day", raining: false } },
  { label: "Cold water", water: { depth: 4, climate: "cold", time: "day", raining: false } },
  { label: "Deep, by night", water: { depth: 6, climate: "mild", time: "night", raining: false } },
];

/** A catch's share in each kind of water the wiki quotes ("—" where it does not bite). */
export function describeFishingCatchShares(catch_id: FishingCatchId): Array<{ label: string; share: number }> {
  return FISHING_WIKI_WATERS.map(({ label, water }) => ({
    label,
    share: getFishingCatchShares(water).find((entry) => entry.catch_id === catch_id)?.share ?? 0,
  }));
}

/** "28% in the shallows, 13% in deep water": where a catch comes up, by share. */
export function describeWhereCatchBites(catch_id: FishingCatchId): string {
  const waters = describeFishingCatchShares(catch_id).filter((entry) => entry.share > 0);
  return formatList(waters.map(({ label, share }) => `${formatPercent(share)} in ${label.toLowerCase()}`));
}

/** The fishing rod's rows on its item entry. */
export function buildFishingRodWikiStats(): WikiStat[] {
  return [
    {
      label: "Casts",
      value: `Up to ${formatDistance(FISHING_CAST_REACH)} out`,
      hint: "Right click open water with the rod in hand; the float lands where the crosshair meets the water",
    },
    {
      label: "Needs",
      value: `Open water at least ${formatDistance(FISHING_MIN_WATER_DEPTH)} deep`,
      hint: "Not ice, not a puddle, and nothing in the line's way — and not while swimming",
    },
    {
      label: "A bite comes",
      value: `${formatSeconds(FISH_BITE_MIN_WAIT_SECONDS)}–${formatSeconds(FISH_BITE_MAX_WAIT_SECONDS)} after the float lands`,
      hint: `${formatPercent(1 - FISH_BITE_RAIN_WAIT_MULTIPLIER)} sooner in the rain; the fishing tree's Patient Angler sooner still`,
    },
    {
      label: "Reel it in within",
      value: formatSeconds(FISH_BITE_WINDOW_SECONDS),
      hint: "The float is pulled under while a fish bites: right click again to land it. Too early brings the line back empty, too late and it gets away",
    },
    {
      label: "The line snaps",
      value: `Past ${formatDistance(FISHING_LINE_MAX_LENGTH)} from the float`,
      hint: "Putting the rod away or diving in loses the line too",
    },
  ];
}

/** An item's "Fished up" row, or null when no catch is it. */
export function describeItemFishingSources(item_type_id: ItemTypeId): WikiStat | null {
  const catches: readonly IFishingCatchDefinition[] = listFishingCatchesOf(item_type_id);
  if (catches.length === 0) {
    return null;
  }
  return {
    label: "Fished up",
    value: catches.map((definition) => describeWhereCatchBites(definition.catch_id)).join("; "),
    hint: "Its share of what a line brings up in each kind of water; luck draws rare fish and treasure up more often",
  };
}

/** "6 per perch, … 40 per golden carp": the fishing tree's experience per catch. */
export function describeFishingExperience(): string {
  const byExperience = new Map<number, string[]>();
  for (const definition of listFishingCatches()) {
    const names = byExperience.get(definition.experience) ?? [];
    names.push(definition.display_name.toLowerCase());
    byExperience.set(definition.experience, names);
  }
  return [...byExperience.entries()]
    .sort(([a], [b]) => a - b)
    .map(([experience, names]) => `${formatNumber(experience)} per ${formatList(names, "or")}`)
    .join(", ");
}

/** What the fishing page says makes water cold and deep. */
export function describeFishingWaterKinds(): string {
  return `Water is deep where it is at least ${formatDistance(FISHING_DEEP_WATER_DEPTH)} deep at the float, and cold where snow or ice lies within ${formatDistance(FISHING_COLD_WATER_RADIUS)} of it; night is from dusk to dawn.`;
}
