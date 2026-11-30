// item-use-action-wiki-stats.ts
//
// The rows of an item's wiki entry that come from its use action: a melee
// weapon's strike, food's healing, a wearable's slot and print, and — through their
// own modules — a block item's block, a bow, a hoe, seeds, a spell focus,
// a grimoire, a potion and the shears.

import {
  DEFAULT_MELEE_STRIKE_ID,
  MELEE_ATTACK_VERTICAL_REACH,
  getMeleeStrikeDefinition,
  type MeleeStrikeId,
} from "@lorahworld/common/Combat";
import { getSkillTreeDefinition } from "@lorahworld/common/SkillTrees";
import type { ItemTypeDefinition, ItemUseAction } from "@lorahworld/common/Inventory";
import { getPlayerStatDefinition } from "@lorahworld/common/PlayerStats";
import { getEquipmentSlotDefinition, getFabricPatternDefinition } from "@lorahworld/common/Equipment";
import type { WikiStat } from "./wiki-stat-list";
import { buildBowWikiStats } from "./bow-wiki-stats";
import { buildPlantWikiStats, buildTillWikiStats } from "./farming-item-wiki-stats";
import { buildPlaceBlockWikiStats } from "./block-item-wiki-stats";
import { buildSpellItemWikiStats } from "./spell-focus-wiki-stats";
import { buildGrimoireWikiStats } from "./grimoire-wiki-stats";
import { buildPotionWikiStats } from "./potion-wiki-stats";
import { buildShearsWikiStats } from "./shepherd-wiki-stats";
import { buildFishingRodWikiStats } from "./fishing-wiki-stats";
import { formatDistance, formatRadiansAsDegrees, formatSeconds } from "./stat-formatting";

function buildMeleeWikiStats(strike_id: MeleeStrikeId): WikiStat[] {
  const strike = getMeleeStrikeDefinition(strike_id);
  return [
    {
      label: "Damage per swing",
      value: String(strike.damage),
      hint: `${strike.display_name}; scaled by the ${getPlayerStatDefinition("attack").display_name} stat`,
    },
    { label: "Reach", value: formatDistance(strike.range) },
    {
      label: "Swing arc",
      value: formatRadiansAsDegrees(strike.arc_radians),
      hint: "Centred on where you are facing",
    },
    {
      label: "Vertical reach",
      value: formatDistance(MELEE_ATTACK_VERTICAL_REACH),
      hint: "Height difference a swing can cross",
    },
    { label: "Cooldown", value: formatSeconds(strike.cooldown_seconds) },
    ...(strike.skill_tree_id
      ? [
          {
            label: "Trains",
            value: getSkillTreeDefinition(strike.skill_tree_id).display_name,
            hint: "Every point of damage its strikes deal a mob is experience",
          },
        ]
      : []),
  ];
}

function buildWearableWikiStats(definition: ItemTypeDefinition): WikiStat[] {
  const wearable = definition.wearable;
  if (!wearable) {
    return [];
  }
  const slot = getEquipmentSlotDefinition(wearable.slot);
  return [
    {
      label: "Worn on",
      value: slot.display_name,
      hint: `${slot.description} Right click with it in the hotbar to put it on, or use the inventory menu's equipment panel.`,
    },
    {
      label: "Dye",
      value: wearable.tintable ? "Takes a dye" : "Fixed colour",
      hint: wearable.tintable
        ? "Pick up a dye in the inventory and click it — carried or worn — to colour it; the clothes a character starts in are dyed their default outfit colours from the character editor"
        : "Always drawn in its own colour",
    },
    ...(wearable.pattern
      ? [
          {
            label: "Print",
            value: getFabricPatternDefinition(wearable.pattern.pattern_id).display_name,
            hint: getFabricPatternDefinition(wearable.pattern.pattern_id).description,
          },
        ]
      : []),
  ];
}

/** What using an item does, by its use action, with the numbers behind it. */
export function buildItemUseActionWikiStats(
  definition: ItemTypeDefinition,
): WikiStat[] {
  const use_action: ItemUseAction | undefined = definition.use_action;
  if (!use_action) {
    return [];
  }
  switch (use_action.kind) {
    case "melee":
      return buildMeleeWikiStats(use_action.strike_id ?? DEFAULT_MELEE_STRIKE_ID);
    case "place_block":
      return buildPlaceBlockWikiStats(use_action.block_type);
    case "consume":
      return [
        {
          label: "Restores",
          value: `${use_action.heal_amount} health`,
          hint: "Right click eats one; the healing lands gradually rather than at once",
        },
        {
          label: "Over",
          value: formatSeconds(use_action.heal_duration_seconds),
          hint: "Eating again while still mending adds to what is left to heal",
        },
        {
          label: "Rate",
          value: `${Math.round((use_action.heal_amount / use_action.heal_duration_seconds) * 10) / 10} health per second`,
        },
      ];
    case "bow":
      return buildBowWikiStats(use_action.bow_id);
    case "till":
      return buildTillWikiStats();
    case "plant":
      return buildPlantWikiStats(use_action.block_type);
    case "equip":
      return buildWearableWikiStats(definition);
    case "spell":
      return buildSpellItemWikiStats(definition);
    case "study":
      return buildGrimoireWikiStats(definition);
    case "drink":
      return buildPotionWikiStats(use_action.potion_id);
    case "shear":
      return buildShearsWikiStats();
    case "fish":
      return buildFishingRodWikiStats();
  }
}
