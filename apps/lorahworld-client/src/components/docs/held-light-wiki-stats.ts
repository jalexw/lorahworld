// held-light-wiki-stats.ts
//
// What the wiki says about an item that lights the dark while held (its
// `held_light`: the torch) — how far its light reaches and how it burns —
// quoted from the item registry.

import type { ItemTypeDefinition } from "@lorahworld/common/Inventory";
import type { WikiStat } from "./wiki-stat-list";
import { formatDistance, formatPercent } from "./stat-formatting";

export function buildHeldLightWikiStats(definition: ItemTypeDefinition): WikiStat[] {
  const light = definition.held_light;
  if (!light) {
    return [];
  }
  return [
    {
      label: "Light",
      value: `${formatDistance(light.radius)} round its holder`,
      hint: "While it is held — by you, another player or a mob — it lights the ground and walls this far round its bearer, and everyone near sees it",
    },
    {
      label: "Flicker",
      value: light.flicker > 0 ? `±${formatPercent(light.flicker)}` : "Steady",
      hint: "How much its light wavers as the flame burns",
    },
  ];
}
