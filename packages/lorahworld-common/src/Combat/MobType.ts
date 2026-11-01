/**
 * Every kind of mob that can spawn in a world. Mirrors the item type
 * registry pattern: the id union is derived from the registry keys, stats
 * live here in the common package (the server simulation is the authority),
 * and the 3D model shown for each mob type is registered client-side.
 *
 * Mobs come in two temperaments: the hostile monsters (slimes, imps,
 * goblins, evil wizards, skeletons and cave spiders — and the dungeon
 * dwellers: wraiths, stone golems, the broodmother, and the Demon King's
 * hellhounds and dread knights and the king himself) that come out in
 * the dark and hunt players, and
 * the passive animals (deer, rabbits, and the wild turkeys of the autumn
 * forests — `animal-mob-types.ts` — and the animals of their own biomes:
 * the sheep of the grasslands, the mountain goats of the stone and snow,
 * the penguins of the ice and the camels of the sand, a file each) that
 * graze by day and bolt from whatever hurts them. The bear
 * (`bear-mob-type.ts`) is the exception: hostile, but out by day with the
 * animals. A type may come in cosmetic variants (a rabbit's or a bear's
 * coat, a turkey's plumage, a sheep's fleece — see `mob-variants.ts`), and
 * may only spawn on certain ground (`spawn_terrain`).
 */

import {
  getPlayerHitboxCenterHeight,
  getPlayerHitboxRadius,
  getSpellCastHeight,
} from "./character-metrics";
import { GOBLIN_APPEARANCE } from "./goblin-appearance";
import { EVIL_WIZARD_APPEARANCE } from "./evil-wizard-appearance";
import type { EquipmentLoadout } from "@/Equipment/EquipmentLoadout";
import { createStarterLoadout } from "@/Equipment/starter-outfit";
import { ANIMAL_MOB_TYPES } from "./animal-mob-types";
import { BEAR_MOB_TYPES } from "./bear-mob-type";
import { SHEEP_MOB_TYPES } from "./sheep-mob-type";
import { MOUNTAIN_GOAT_MOB_TYPES } from "./mountain-goat-mob-type";
import { PENGUIN_MOB_TYPES } from "./penguin-mob-type";
import { CAMEL_MOB_TYPES } from "./camel-mob-type";
import { SKELETON_MOB_TYPES } from "./skeleton-mob-type";
import { SPIDER_MOB_TYPES } from "./spider-mob-types";
import { WRAITH_MOB_TYPES } from "./wraith-mob-type";
import { TRAINING_DUMMY_MOB_TYPES } from "./training-dummy-mob-type";
import { STONE_GOLEM_MOB_TYPES } from "./stone-golem-mob-type";
import { HELLHOUND_MOB_TYPES } from "./hellhound-mob-type";
import { DREAD_KNIGHT_MOB_TYPES } from "./dread-knight-mob-type";
import { DEMON_KING_MOB_TYPES } from "./demon-king-mob-type";
import type { MobTypeDefinition, MobTypeId } from "./MobTypeDefinition";

export {
  mobTypeIds,
  isMobTypeId,
  mobTemperaments,
  mobSpawnLights,
} from "./MobTypeDefinition";
export type {
  MobTypeId,
  MobTemperament,
  MobSpawnLight,
  IMobRangedAttack,
  IMobVariantDefinition,
  MobTypeDefinition,
} from "./MobTypeDefinition";

/** How often a slain goblin drops a handful of arrows, and how many. */

/** How often a slain evil wizard drops a mage's wand. */
export const EVIL_WIZARD_MAGE_WAND_DROP_CHANCE = 0.1 as const satisfies number;

/** How often a slain evil wizard drops an ember wand. */
export const EVIL_WIZARD_EMBER_WAND_DROP_CHANCE = 0.06 as const satisfies number;

/** How often a slain evil wizard drops the Grimoire of Hellfire. */
export const EVIL_WIZARD_GRIMOIRE_DROP_CHANCE = 0.02 as const satisfies number;
export const GOBLIN_ARROW_DROP_CHANCE = 0.75 as const satisfies number;
export const GOBLIN_ARROW_DROP_RANGE = [2, 5] as const satisfies readonly [
  number,
  number,
];
/** How often a slain goblin drops its hunting bow, or (rarer) a longbow. */
export const GOBLIN_HUNTING_BOW_DROP_CHANCE = 0.08 as const satisfies number;
export const GOBLIN_LONGBOW_DROP_CHANCE = 0.02 as const satisfies number;
/** Now and then a goblin carries a sword — the world's source of them. */
export const GOBLIN_IRON_SWORD_DROP_CHANCE = 0.05 as const satisfies number;
/** A goblin's rarer prize: a battleaxe taken in some raid. */
export const GOBLIN_IRON_BATTLEAXE_DROP_CHANCE = 0.03 as const satisfies number;
/**
 * Goblins raid farms: a slain goblin sometimes drops a stolen hoe (the
 * world's source of them) or a pouch of wheat seeds.
 */
export const GOBLIN_HOE_DROP_CHANCE = 0.12 as const satisfies number;
export const GOBLIN_WHEAT_SEEDS_DROP_CHANCE = 0.3 as const satisfies number;
export const GOBLIN_WHEAT_SEEDS_DROP_RANGE = [1, 3] as const satisfies readonly [
  number,
  number,
];
/**
 * Goblins raid by torchlight: a slain goblin often drops a torch or two —
 * the world's everyday source of them.
 */
export const GOBLIN_TORCH_DROP_CHANCE = 0.35 as const satisfies number;
export const GOBLIN_TORCH_DROP_RANGE = [1, 3] as const satisfies readonly [
  number,
  number,
];

export const MOB_TYPES: Record<MobTypeId, MobTypeDefinition> = {
  slime: {
    mob_type_id: "slime",
    display_name: "Slime",
    temperament: "hostile",
    max_health: 20,
    move_speed: 3.5,
    wander_speed: 1.5,
    wander_idle_chance: 0,
    attack_damage: 5,
    attack_range: 1.4,
    attack_cooldown_seconds: 1.2,
    aggro_radius: 10,
    hit_radius: 0.7,
    hitbox_center_height: 0.5,
    spawn_weight: 7,
    spawns_in: "darkness",
  },
  imp: {
    mob_type_id: "imp",
    display_name: "Imp",
    temperament: "hostile",
    max_health: 35,
    move_speed: 5,
    wander_speed: 2,
    wander_idle_chance: 0,
    attack_damage: 9,
    attack_range: 1.6,
    attack_cooldown_seconds: 1.0,
    aggro_radius: 14,
    hit_radius: 0.6,
    hitbox_center_height: 0.9,
    spawn_weight: 3,
    spawns_in: "darkness",
  },
  goblin: {
    mob_type_id: "goblin",
    display_name: "Goblin",
    temperament: "hostile",
    max_health: 30,
    move_speed: 4.5,
    wander_speed: 1.8,
    wander_idle_chance: 0,
    attack_damage: 7,
    attack_range: 1.8,
    attack_cooldown_seconds: 0.9,
    aggro_radius: 12,
    // A goblin wears the player rig, so it is exactly as big a target as a
    // player of its height would be
    hit_radius: getPlayerHitboxRadius(GOBLIN_APPEARANCE),
    hitbox_center_height: getPlayerHitboxCenterHeight(GOBLIN_APPEARANCE),
    spawn_weight: 4,
    spawns_in: "darkness",
    appearance: GOBLIN_APPEARANCE,
    // Scraps of leather over its default trousers, and bare feet
    equipment: {
      ...createStarterLoadout(GOBLIN_APPEARANCE),
      torso: { item_type_id: "leather_tunic" },
      feet: null,
    },
    // Goblins are where arrows (and, now and then, a bow) come from — and torches
    loot: [
      {
        item_type_id: "arrow",
        chance: GOBLIN_ARROW_DROP_CHANCE,
        quantity: GOBLIN_ARROW_DROP_RANGE,
      },
      { item_type_id: "hunting_bow", chance: GOBLIN_HUNTING_BOW_DROP_CHANCE },
      { item_type_id: "longbow", chance: GOBLIN_LONGBOW_DROP_CHANCE },
      { item_type_id: "iron_sword", chance: GOBLIN_IRON_SWORD_DROP_CHANCE },
      { item_type_id: "iron_battleaxe", chance: GOBLIN_IRON_BATTLEAXE_DROP_CHANCE },
      { item_type_id: "hoe", chance: GOBLIN_HOE_DROP_CHANCE },
      {
        item_type_id: "wheat_seeds",
        chance: GOBLIN_WHEAT_SEEDS_DROP_CHANCE,
        quantity: GOBLIN_WHEAT_SEEDS_DROP_RANGE,
      },
      {
        item_type_id: "torch",
        chance: GOBLIN_TORCH_DROP_CHANCE,
        quantity: GOBLIN_TORCH_DROP_RANGE,
      },
    ],
  },
  evil_wizard: {
    mob_type_id: "evil_wizard",
    display_name: "Evil Wizard",
    temperament: "hostile",
    max_health: 45,
    move_speed: 4,
    wander_speed: 1.5,
    wander_idle_chance: 0,
    // The damage its fireballs carry (unscaled by any stat)
    attack_damage: 14,
    // How far it will lob a fireball
    attack_range: 16,
    attack_cooldown_seconds: 1.8,
    aggro_radius: 18,
    hit_radius: getPlayerHitboxRadius(EVIL_WIZARD_APPEARANCE),
    hitbox_center_height: getPlayerHitboxCenterHeight(EVIL_WIZARD_APPEARANCE),
    // Never a random spawn: wizards only appear at their totems
    spawn_weight: 0,
    // Were it ever rolled, it would be a creature of the dark
    spawns_in: "darkness",
    ranged_attack: {
      spell_id: "fireball",
      cast_height: getSpellCastHeight(EVIL_WIZARD_APPEARANCE),
      keep_distance: 6,
    },
    appearance: EVIL_WIZARD_APPEARANCE,
    held_item_type_id: "fire_staff",
    // Its purple robe, and the pointed hat dyed to match
    equipment: {
      ...createStarterLoadout(EVIL_WIZARD_APPEARANCE),
      torso: { item_type_id: "wizard_robe", color: EVIL_WIZARD_APPEARANCE.shirtColor },
      head: { item_type_id: "wizard_hat", color: EVIL_WIZARD_APPEARANCE.shirtColor },
    },
    // A wand now and then, and very rarely the grimoire of his fire
    loot: [
      { item_type_id: "mage_wand", chance: EVIL_WIZARD_MAGE_WAND_DROP_CHANCE },
      { item_type_id: "ember_wand", chance: EVIL_WIZARD_EMBER_WAND_DROP_CHANCE },
      { item_type_id: "grimoire_hellfire", chance: EVIL_WIZARD_GRIMOIRE_DROP_CHANCE },
    ],
  },
  ...ANIMAL_MOB_TYPES,
  ...SHEEP_MOB_TYPES,
  ...MOUNTAIN_GOAT_MOB_TYPES,
  ...PENGUIN_MOB_TYPES,
  ...CAMEL_MOB_TYPES,
  ...BEAR_MOB_TYPES,
  ...SKELETON_MOB_TYPES,
  ...SPIDER_MOB_TYPES,
  ...WRAITH_MOB_TYPES,
  ...STONE_GOLEM_MOB_TYPES,
  ...HELLHOUND_MOB_TYPES,
  ...DREAD_KNIGHT_MOB_TYPES,
  ...DEMON_KING_MOB_TYPES,
  ...TRAINING_DUMMY_MOB_TYPES,
};

export function getMobTypeDefinition(mob_type_id: MobTypeId): MobTypeDefinition {
  const definition = MOB_TYPES[mob_type_id];
  if (!definition) {
    throw new Error(`Unknown mob type: '${String(mob_type_id)}'`);
  }
  return definition;
}

export function listMobTypeDefinitions(): readonly MobTypeDefinition[] {
  return Object.values(MOB_TYPES);
}

/**
 * What a rig-wearing mob wears: its own outfit, or the starter outfit in
 * its appearance's default colours. Null for mobs that do not wear the rig.
 */
export function getMobEquipmentLoadout(
  definition: MobTypeDefinition,
): EquipmentLoadout | null {
  if (!definition.appearance) {
    return null;
  }
  return definition.equipment ?? createStarterLoadout(definition.appearance);
}
