// nest-wiki-stats.ts
//
// What the wiki says about the birds that come home to a bird's nest: the
// roosting kinds of the client's bird registry (`game/world/birds/`), how
// far round a nest their flocks come from, and when — quoted from the
// birds' own tuning, so the entry stays true when it changes.

import type { BlockType } from "@lorahworld/common/Blocks";
import { formatDaylightCycleClock } from "@lorahworld/common/WorldTime";
import { listBirdKindDefinitions } from "@/game/world/birds/bird-kinds";
import { ROOST_PHASE_RANGE } from "@/game/world/birds/bird-conditions";
import { ROOST_SEARCH_RADIUS } from "@/game/world/birds/flocks/flock-tracker";
import type { WikiStat } from "./wiki-stat-list";
import { formatDistance, formatList } from "./stat-formatting";

/** The block the roosting birds come home to. */
export const ROOST_BLOCK_TYPE = "BIRD_NEST" as const satisfies BlockType;

/** "Roosting birds": the kinds whose flocks come home to a nest at dusk. */
export function buildNestRoostWikiStats(block_type: BlockType): WikiStat[] {
  if (block_type !== ROOST_BLOCK_TYPE) {
    return [];
  }
  const kinds = listBirdKindDefinitions().filter((kind) => kind.roosts);
  if (kinds.length === 0) {
    return [];
  }
  return [
    {
      label: "Roosting birds",
      value: formatList(kinds.map((kind) => kind.display_name)),
      hint: `As the sun sinks toward the horizon (from ${formatDaylightCycleClock(ROOST_PHASE_RANGE[0])} on the day's clock), a flock of these that gathered within ${formatDistance(ROOST_SEARCH_RADIUS)} of a nest flies home to it and settles in for the night`,
    },
  ];
}
