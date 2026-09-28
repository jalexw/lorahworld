// bow-wiki-stats.ts
//
// What the wiki says about a bow (from the shared bow registry and archery
// tuning) and about the arrows it looses, so the item page quotes the real
// numbers rather than prose.

import {
  ARROW_GRAVITY,
  BOW_MIN_ARROW_SPEED_FRACTION,
  BOW_MIN_DRAW_FRACTION,
  getBowDefinition,
  type BowId,
} from "@lorahworld/common/Archery";
import { getItemTypeDefinition } from "@lorahworld/common/Inventory";
import { getSkillTreeDefinition } from "@lorahworld/common/SkillTrees";
import type { WikiStat } from "./wiki-stat-list";
import { formatNumber, formatSeconds, formatSpeed } from "./stat-formatting";

/** The anchor of the skills page's archery tree. */
export const ARCHERY_SKILL_TREE_ANCHOR = "/docs/skills#skill-tree-archery" as const;

/** A bow's draw, damage, arrow flight and ammunition. */
export function buildBowWikiStats(bow_id: BowId): WikiStat[] {
  const bow = getBowDefinition(bow_id);
  const ammo = getItemTypeDefinition(bow.ammo_item_type_id);
  const archery = getSkillTreeDefinition("archery").display_name;
  return [
    {
      label: "Draw time",
      value: formatSeconds(bow.draw_seconds),
      hint: `Hold left click to draw, let go to loose. Letting go before ${formatNumber(BOW_MIN_DRAW_FRACTION * 100)}% of the draw just lowers the bow; right click lowers it too`,
    },
    {
      label: "Damage at full draw",
      value: formatNumber(bow.damage),
      hint: `Climbs with the draw from nothing to this; the ${archery} skill tree adds to it`,
    },
    {
      label: "Arrow speed",
      value: formatSpeed(bow.arrow_speed),
      hint: `At full draw (${formatNumber(BOW_MIN_ARROW_SPEED_FRACTION * 100)}% of it barely drawn). Arrows arc down at ${formatNumber(ARROW_GRAVITY)} units/s², so aim above a distant target`,
    },
    {
      label: "Ammunition",
      value: ammo.display_name,
      hint: "One per shot, taken from the first stack in your inventory; a bow with none cannot be drawn",
    },
    {
      label: "Trains",
      value: archery,
      hint: "Every arrow that wounds a mob earns archery experience",
    },
  ];
}
