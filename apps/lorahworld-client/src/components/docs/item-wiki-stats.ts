import {
  DEFAULT_MELEE_STRIKE_ID,
  MELEE_ATTACK_VERTICAL_REACH,
  getMeleeStrikeDefinition,
  getSpellDefinition,
  type SpellDefinition,
} from "@lorahworld/common/Combat";
import {
  getSkillTreeDefinition,
  listAbilitySkillsInTree,
} from "@lorahworld/common/SkillTrees";
import { describeSkillAbility } from "@lorahworld/common/ItemAbilities";
import {
  BLOCK_INTERACTION_REACH,
  BLOCK_MATERIALS,
  getBlockDisplayScale,
  getBlockTypeDefinition,
  type BlockMaterial,
  type BlockShape,
  type IBlockTypeDefinition,
} from "@lorahworld/common/Blocks";
import {
  BLOCK_DROP_TABLES,
  blockDropQuantityRange,
  getBlockBreakSeconds,
  type IBlockDropEntry,
  listItemTypeDefinitions,
  type ItemTypeDefinition,
  type ItemTypeId,
  type ItemUseAction,
} from "@lorahworld/common/Inventory";
import { BLOCK_TYPES } from "@lorahworld/common/Blocks";
import { getPlayerStatDefinition } from "@lorahworld/common/PlayerStats";
import { getEquipmentSlotDefinition } from "@lorahworld/common/Equipment";
import type { WikiStat } from "./wiki-stat-list";
import { describeSpellPower } from "./spell-wiki-stats";
import { buildBowWikiStats } from "./bow-wiki-stats";
import { describeItemMobSources } from "./mob-loot-wiki-stats";
import {
  buildGrowingBlockWikiStats,
  buildPlantWikiStats,
  buildTillWikiStats,
} from "./farming-item-wiki-stats";
import { describeItemHarvestSources } from "./farm-harvest-wiki-stats";
import { getFarmBlockDefinition } from "@lorahworld/common/Farming";
import {
  formatDistance,
  formatNumber,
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
    case "spell": {
      const primary: string = getSpellDefinition(use_action.spell_id).display_name;
      if (use_action.secondary_spell_id === undefined) {
        return `Casts ${primary}`;
      }
      return `Casts ${primary} / ${getSpellDefinition(use_action.secondary_spell_id).display_name}`;
    }
    case "place_block":
      return `Places ${getBlockTypeDefinition(use_action.block_type).display_name}`;
    case "consume":
      return "Food";
    case "equip":
      return "Wearable";
    case "bow":
      return "Bow";
    case "till":
      return "Tills soil";
    case "plant":
      return `Sows ${getFarmBlockDefinition(use_action.block_type)?.display_name ?? getBlockTypeDefinition(use_action.block_type).display_name}`;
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
  bush: "Bush",
  berry_bush: "Berry bush",
  campfire: "Campfire",
  pumpkin: "Pumpkin",
  tilled_soil: "Tilled soil",
  crop: "Crop",
  carpet: "Carpet",
  banner: "Banner",
  throne: "Throne",
  stairs: "Stairs",
  battlement: "Battlement",
  chest: "Chest",
  railing: "Railing",
};

const BLOCK_SHAPE_HINTS: Record<BlockShape, string> = {
  cube: "Fills its whole cell on the block grid",
  cross: "Crossed sprite planes standing on the cell floor, Minecraft-style",
  rock_pile: "A few small stones scattered on the cell floor",
  bush: "A rounded leafy shrub standing on the cell floor",
  berry_bush: "A rounded leafy shrub standing on the cell floor, studded with berries",
  campfire: "Crossed logs and flames inside a ring of stones on the cell floor",
  pumpkin: "A squat, ribbed pumpkin with a curling stem, sitting on the cell floor",
  tilled_soil: "A thin layer of furrowed earth lying on the cell floor",
  crop: "Furrowed earth on the cell floor with a crop's stalks rising from it, drawn by its growth stage",
  carpet: "A thin square of cloth lying flat on the cell floor",
  banner: "A cloth banner hanging from an iron standard on the cell floor, facing south",
  throne: "A high-backed, horned throne on the cell floor, facing south",
  stairs: "A half-height tread before a full-height step, the tread towards whoever placed it; solid as it looks, so a flight is walked up without jumping",
  battlement: "A half-height course of masonry with a merlon at each corner, so a row of them crenellates a wall top; solid as its whole cell",
  chest: "An iron-banded chest a little smaller than its cell, its latch towards whoever placed it; solid as its whole cell",
  railing: "A post with two rails through it, running across the way it faces, so a row of them rails a bridge's edge; solid as its whole cell",
};

export const BLOCK_MATERIAL_LABELS: Record<BlockMaterial, string> = {
  earth: "Earth",
  stone: "Stone",
  wood: "Wood",
  foliage: "Foliage",
};

/** "Instant" or the bare-hand break time, e.g. "3s". */
export function describeBlockHardness(block: IBlockTypeDefinition): string {
  return block.hardness <= 0 ? "Instant" : formatSeconds(block.hardness);
}

/**
 * The tools that break a block faster than a bare hand, fastest first:
 * "Stone Axe (4×, 0.75s)". Empty when only bare hands will do.
 */
export function listToolsForBlock(
  block: IBlockTypeDefinition,
): { item: ItemTypeDefinition; multiplier: number; seconds: number }[] {
  const tools: { item: ItemTypeDefinition; multiplier: number; seconds: number }[] = [];
  for (const item of listItemTypeDefinitions()) {
    const multiplier: number | undefined = item.mining_speed?.[block.material];
    if (multiplier !== undefined && multiplier !== 1) {
      tools.push({
        item,
        multiplier,
        seconds: getBlockBreakSeconds(block.block_type, item.item_type_id),
      });
    }
  }
  return tools.sort((a, b) => b.multiplier - a.multiplier);
}

/** "4× on Wood, 2× on Foliage": a tool's mining speeds, fastest first. */
export function describeMiningSpeed(
  mining_speed: NonNullable<ItemTypeDefinition["mining_speed"]>,
): string {
  return BLOCK_MATERIALS.filter((material) => mining_speed[material] !== undefined)
    .map((material) => ({ material, multiplier: mining_speed[material]! }))
    .sort((a, b) => b.multiplier - a.multiplier)
    .map(
      ({ material, multiplier }) =>
        `${formatNumber(multiplier)}× on ${BLOCK_MATERIAL_LABELS[material]}`,
    )
    .join(", ");
}

/** "Berry Bush (1–4)", "Leaves (25% chance)": one drop source for the wiki. */
export function describeBlockDropSource(
  block: IBlockTypeDefinition,
  entry: IBlockDropEntry,
): string {
  const [min, max] = blockDropQuantityRange(entry);
  const quantity: string =
    max > min ? ` (${min}–${max})` : min > 1 ? ` (×${min})` : "";
  const chance: string =
    entry.chance >= 1 ? "" : ` (${Math.round(entry.chance * 100)}% chance)`;
  return `${block.display_name}${quantity}${chance}`;
}

/** The blocks whose drop tables can leave this item on the ground. */
export function listBlocksDroppingItem(
  item_type_id: ItemTypeId,
): { block: IBlockTypeDefinition; entry: IBlockDropEntry }[] {
  const sources: { block: IBlockTypeDefinition; entry: IBlockDropEntry }[] = [];
  for (const block_type of BLOCK_TYPES) {
    for (const entry of BLOCK_DROP_TABLES[block_type]) {
      if (entry.item_type_id === item_type_id) {
        sources.push({ block: getBlockTypeDefinition(block_type), entry });
      }
    }
  }
  return sources;
}

/**
 * Stats every item carries whatever it does: how it stacks, and which
 * broken blocks drop it (players spawn with empty pockets, so this is how
 * an item is found in the first place).
 */
function buildInventoryWikiStats(definition: ItemTypeDefinition): WikiStat[] {
  const stats: WikiStat[] = [
    {
      label: "Stack size",
      value: String(definition.max_stack_size),
      hint:
        definition.max_stack_size > 1
          ? "How many fit in one inventory slot"
          : "Takes a whole inventory slot",
    },
  ];
  if (definition.mining_speed) {
    stats.push({
      label: "Mining speed",
      value: describeMiningSpeed(definition.mining_speed),
      hint: "How much faster than a bare hand it breaks blocks of these materials; hold left click on a block to mine it",
    });
  }
  const sources = listBlocksDroppingItem(definition.item_type_id);
  if (sources.length > 0) {
    stats.push({
      label: "Dropped by",
      value: sources
        .map(({ block, entry }) => describeBlockDropSource(block, entry))
        .join(", "),
      hint: "Break the block and the drop pops out; walk over it to pick it up",
    });
  }
  const mobSources = describeItemMobSources(definition.item_type_id);
  if (mobSources) {
    stats.push(mobSources);
  }
  const harvestSources = describeItemHarvestSources(definition.item_type_id);
  if (harvestSources) {
    stats.push(harvestSources);
  }
  return stats;
}

/**
 * For a weapon that can be taught abilities: how many it holds and which
 * tree's, and the abilities that tree can teach it.
 */
export function buildItemAbilitySlotsWikiStats(definition: ItemTypeDefinition): WikiStat[] {
  const slots = definition.ability_slots;
  if (!slots) {
    return [];
  }
  const tree = getSkillTreeDefinition(slots.tree_id);
  return [
    {
      label: "Ability slots",
      value: `${slots.count} (${tree.display_name})`,
      hint: "Learned abilities of the tree bound to it in the inventory (I), beside its own; R switches between them",
    },
    {
      label: "Can be taught",
      value: listAbilitySkillsInTree(slots.tree_id)
        .map((skill) => describeSkillAbility(skill.ability).display_name)
        .join(", "),
      hint: `Learned in the ${tree.display_name} skill tree`,
    },
  ];
}

export function buildItemWikiStats(
  definition: ItemTypeDefinition,
): WikiStat[] {
  return [
    ...buildItemUseActionWikiStats(definition),
    ...buildItemAbilitySlotsWikiStats(definition),
    ...buildInventoryWikiStats(definition),
  ];
}

function buildItemUseActionWikiStats(
  definition: ItemTypeDefinition,
): WikiStat[] {
  const use_action: ItemUseAction | undefined = definition.use_action;
  if (!use_action) {
    return [];
  }

  if (use_action.kind === "melee") {
    const strike = getMeleeStrikeDefinition(use_action.strike_id ?? DEFAULT_MELEE_STRIKE_ID);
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
      ...buildGrowingBlockWikiStats(block.block_type),
      ...(getBlockDisplayScale(block.block_type) !== 1
        ? [
            {
              label: "Display size",
              value: `${formatNumber(getBlockDisplayScale(block.block_type))}×`,
              hint: "Drawn this much larger than its shape's authored size; it still occupies one cell",
            },
          ]
        : []),
      {
        label: "Solid",
        value: block.solid ? "Yes" : "No",
        hint: block.solid
          ? "Stand on it; walk into it and it blocks you"
          : "Bodies pass straight through it",
      },
      {
        label: "Hardness",
        value: describeBlockHardness(block),
        hint:
          block.hardness <= 0
            ? "Breaks the moment you strike it"
            : "How long holding left click on it with bare hands takes to break it",
      },
      {
        label: "Material",
        value: BLOCK_MATERIAL_LABELS[block.material],
        hint: "Tools with a mining speed for this material break it faster",
      },
      ...(block.hardness > 0 && listToolsForBlock(block).length > 0
        ? [
            {
              label: "Best tools",
              value: listToolsForBlock(block)
                .map(
                  ({ item, multiplier, seconds }) =>
                    `${item.display_name} (${formatNumber(multiplier)}×, ${formatSeconds(seconds)})`,
                )
                .join(", "),
            },
          ]
        : []),
    ];
  }

  if (use_action.kind === "consume") {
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
  }

  if (use_action.kind === "bow") {
    return buildBowWikiStats(use_action.bow_id);
  }

  if (use_action.kind === "till") {
    return buildTillWikiStats();
  }

  if (use_action.kind === "plant") {
    return buildPlantWikiStats(use_action.block_type);
  }

  if (use_action.kind === "equip") {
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
          ? "The clothes a character starts in are dyed their default outfit colours from the character editor"
          : "Always drawn in its own colour",
      },
    ];
  }

  const spell: SpellDefinition = getSpellDefinition(use_action.spell_id);
  const secondary: SpellDefinition | undefined =
    use_action.secondary_spell_id !== undefined
      ? getSpellDefinition(use_action.secondary_spell_id)
      : undefined;
  return [
    ...buildSpellFocusWikiStats(spell, secondary ? "Left click" : undefined),
    ...(secondary ? buildSpellFocusWikiStats(secondary, "Right click") : []),
  ];
}

/**
 * What a focus inherits from one of its spells: its cost, cooldown and the
 * damage or healing it lands. Labels are prefixed with the click that casts
 * it when the focus carries a spell on each button.
 */
function buildSpellFocusWikiStats(
  spell: SpellDefinition,
  click: "Left click" | "Right click" | undefined,
): WikiStat[] {
  const prefix: string = click ? `${click}: ` : "";
  const power = describeSpellPower(spell);
  const governing: string = getPlayerStatDefinition(
    spell.governing_stat,
  ).display_name;
  return [
    ...(click
      ? [{ label: `${click}`, value: `Casts ${spell.display_name}` }]
      : []),
    { label: `${prefix}Mana cost`, value: String(spell.mana_cost) },
    { label: `${prefix}Cooldown`, value: formatSeconds(spell.cooldown_seconds) },
    {
      label: `${prefix}${power.label}`,
      value: power.value,
      hint:
        spell.effect.kind === "projectile"
          ? `${power.label === "Damage on hit" ? "Dealt" : "Restored"} by the ${spell.display_name} projectile, scaled by ${governing}`
          : `Restored to the caster by ${spell.display_name}, scaled by ${governing}`,
    },
  ];
}
