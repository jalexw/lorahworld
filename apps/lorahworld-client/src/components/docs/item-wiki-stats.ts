import {
  MELEE_ATTACK_ARC_RADIANS,
  MELEE_ATTACK_COOLDOWN_SECONDS,
  MELEE_ATTACK_DAMAGE,
  MELEE_ATTACK_RANGE,
  MELEE_ATTACK_VERTICAL_REACH,
  getSpellDefinition,
  type SpellDefinition,
} from "@lorahworld/common/Combat";
import {
  BLOCK_INTERACTION_REACH,
  getBlockTypeDefinition,
  type BlockShape,
  type IBlockTypeDefinition,
} from "@lorahworld/common/Blocks";
import type {
  ItemTypeDefinition,
  ItemUseAction,
} from "@lorahworld/common/Inventory";
import type { WikiStat } from "./wiki-stat-list";
import {
  formatDistance,
  formatRadiansAsDegrees,
  formatSeconds,
} from "./stat-formatting";

/** Short label for what left clicking with the item does. */
export function describeItemUseAction(
  use_action: ItemUseAction | undefined,
): string {
  if (!use_action) {
    return "No use action";
  }
  switch (use_action.kind) {
    case "melee":
      return "Melee weapon";
    case "spell":
      return `Casts ${getSpellDefinition(use_action.spell_id).display_name}`;
    case "place_block":
      return `Places ${getBlockTypeDefinition(use_action.block_type).display_name}`;
  }
}

/**
 * The stats the wiki shows for an item, derived entirely from what the item
 * does when used: a melee weapon swings with the shared melee tuning, a spell
 * focus inherits its cost and damage from the spell it casts.
 */
const BLOCK_SHAPE_LABELS: Record<BlockShape, string> = {
  cube: "Cube",
  cross: "Plant",
  rock_pile: "Rock pile",
};

const BLOCK_SHAPE_HINTS: Record<BlockShape, string> = {
  cube: "Fills its whole cell on the block grid",
  cross: "Crossed sprite planes standing on the cell floor, Minecraft-style",
  rock_pile: "A few small stones scattered on the cell floor",
};

export function buildItemWikiStats(
  definition: ItemTypeDefinition,
): WikiStat[] {
  const use_action: ItemUseAction | undefined = definition.use_action;
  if (!use_action) {
    return [];
  }

  if (use_action.kind === "melee") {
    return [
      { label: "Damage per swing", value: String(MELEE_ATTACK_DAMAGE) },
      { label: "Reach", value: formatDistance(MELEE_ATTACK_RANGE) },
      {
        label: "Swing arc",
        value: formatRadiansAsDegrees(MELEE_ATTACK_ARC_RADIANS),
        hint: "Centred on where you are facing",
      },
      {
        label: "Vertical reach",
        value: formatDistance(MELEE_ATTACK_VERTICAL_REACH),
        hint: "Height difference a swing can cross",
      },
      { label: "Cooldown", value: formatSeconds(MELEE_ATTACK_COOLDOWN_SECONDS) },
    ];
  }

  if (use_action.kind === "place_block") {
    const block: IBlockTypeDefinition = getBlockTypeDefinition(
      use_action.block_type,
    );
    return [
      {
        label: "Places",
        value: block.display_name,
        hint: "Right click places onto the block grid; left click breaks the aimed-at block",
      },
      { label: "Reach", value: formatDistance(BLOCK_INTERACTION_REACH) },
      {
        label: "Shape",
        value: BLOCK_SHAPE_LABELS[block.shape],
        hint: BLOCK_SHAPE_HINTS[block.shape],
      },
      {
        label: "Solid",
        value: block.solid ? "Yes" : "No",
        hint: block.solid
          ? "Stand on it; walk into it and it blocks you"
          : "Bodies pass straight through it",
      },
    ];
  }

  const spell: SpellDefinition = getSpellDefinition(use_action.spell_id);
  return [
    { label: "Mana cost", value: String(spell.mana_cost) },
    { label: "Cooldown", value: formatSeconds(spell.cooldown_seconds) },
    {
      label: "Damage on hit",
      value: String(spell.projectile.damage),
      hint: `Dealt by the ${spell.display_name} projectile`,
    },
  ];
}
