/**
 * Every kind of mob that can spawn in a world. Mirrors the item type
 * registry pattern: the id union is derived from the registry keys, stats
 * live here in the common package (the server simulation is the authority),
 * and the 3D model shown for each mob type is registered client-side.
 */

import {
  getPlayerHitboxCenterHeight,
  getPlayerHitboxRadius,
  getSpellCastHeight,
} from "./character-metrics";
import { GOBLIN_APPEARANCE } from "./goblin-appearance";
import { EVIL_WIZARD_APPEARANCE } from "./evil-wizard-appearance";
import type { SpellId } from "./Spell";
import type { ItemTypeId } from "@/Inventory/ItemTypeId";
import type { PlayerAppearanceDefinition } from "@/player/player-appearance-definition";
import type { EquipmentLoadout } from "@/Equipment/EquipmentLoadout";
import { createStarterLoadout } from "@/Equipment/starter-outfit";
import type { IItemDropEntry } from "@/Inventory/item-drops";

export const mobTypeIds = [
  "slime",
  "imp",
  "goblin",
  "evil_wizard",
] as const satisfies readonly string[];

export type MobTypeId = (typeof mobTypeIds)[number];

export function isMobTypeId(value: unknown): value is MobTypeId {
  return (
    typeof value === "string" && (mobTypeIds as readonly string[]).includes(value)
  );
}

/**
 * A mob that fights at range: instead of a melee swing, an attack launches
 * the named spell's projectile at the target (flying, bursting and drawn
 * exactly like a player's cast of it), carrying the mob's `attack_damage`.
 * The mob closes to its `attack_range`, then holds off — and backs away
 * from anyone closer than `keep_distance`, so it is never a sitting duck
 * for a melee rush.
 */
export interface IMobRangedAttack {
  /** The spell whose projectile the mob launches (must be a projectile spell). */
  readonly spell_id: SpellId;
  /** Height above the mob's feet its projectiles leave from. */
  readonly cast_height: number;
  /** Closer than this and the mob retreats to keep its distance. */
  readonly keep_distance: number;
}

export interface MobTypeDefinition {
  readonly mob_type_id: MobTypeId;
  readonly display_name: string;
  /** Health a freshly spawned mob of this type has. */
  readonly max_health: number;
  /** Movement speed (world units per second) while chasing a player. */
  readonly move_speed: number;
  /** Movement speed (world units per second) while wandering aimlessly. */
  readonly wander_speed: number;
  /** Damage dealt to a player by one attack. */
  readonly attack_damage: number;
  /** Horizontal distance within which the mob can attack its target. */
  readonly attack_range: number;
  /** Minimum time between attacks. */
  readonly attack_cooldown_seconds: number;
  /** Players within this distance draw the mob's aggression. */
  readonly aggro_radius: number;
  /** Collision radius for melee swings and projectiles. */
  readonly hit_radius: number;
  /** Height above the mob's ground position of its hitbox centre. */
  readonly hitbox_center_height: number;
  /**
   * Relative chance of this type being picked when the world spawns a mob
   * near a player. `0` for mobs that only ever appear as a structure's
   * garrison (see @/Structures).
   */
  readonly spawn_weight: number;
  /**
   * Set for mobs that fight at range (see {@link IMobRangedAttack}); a mob
   * without it swings in melee at `attack_range`.
   */
  readonly ranged_attack?: IMobRangedAttack;
  /**
   * For mobs wearing the player character rig: the appearance the client
   * draws them with, which their hitbox is derived from here.
   */
  readonly appearance?: PlayerAppearanceDefinition;
  /** For rig-wearing mobs: the item drawn in the mob's hand. */
  readonly held_item_type_id?: ItemTypeId;
  /**
   * For rig-wearing mobs: what the mob wears, through the same equipment
   * system players dress with (see `@/Equipment`) — the evil wizard's hat
   * is a worn `wizard_hat`. Omitted, the mob wears the starter outfit dyed
   * its appearance's default colours (`getMobEquipmentLoadout`).
   */
  readonly equipment?: EquipmentLoadout;
  /**
   * What the mob drops when it is slain (rolled like a block's drop table,
   * see `@/Inventory/item-drops`); omitted for mobs that drop nothing.
   */
  readonly loot?: readonly IItemDropEntry[];
}

/** How often a slain goblin drops a handful of arrows, and how many. */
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

export const MOB_TYPES: Record<MobTypeId, MobTypeDefinition> = {
  slime: {
    mob_type_id: "slime",
    display_name: "Slime",
    max_health: 20,
    move_speed: 3.5,
    wander_speed: 1.5,
    attack_damage: 5,
    attack_range: 1.4,
    attack_cooldown_seconds: 1.2,
    aggro_radius: 10,
    hit_radius: 0.7,
    hitbox_center_height: 0.5,
    spawn_weight: 7,
  },
  imp: {
    mob_type_id: "imp",
    display_name: "Imp",
    max_health: 35,
    move_speed: 5,
    wander_speed: 2,
    attack_damage: 9,
    attack_range: 1.6,
    attack_cooldown_seconds: 1.0,
    aggro_radius: 14,
    hit_radius: 0.6,
    hitbox_center_height: 0.9,
    spawn_weight: 3,
  },
  goblin: {
    mob_type_id: "goblin",
    display_name: "Goblin",
    max_health: 30,
    move_speed: 4.5,
    wander_speed: 1.8,
    attack_damage: 7,
    attack_range: 1.8,
    attack_cooldown_seconds: 0.9,
    aggro_radius: 12,
    // A goblin wears the player rig, so it is exactly as big a target as a
    // player of its height would be
    hit_radius: getPlayerHitboxRadius(GOBLIN_APPEARANCE),
    hitbox_center_height: getPlayerHitboxCenterHeight(GOBLIN_APPEARANCE),
    spawn_weight: 4,
    appearance: GOBLIN_APPEARANCE,
    // Scraps of leather over its default trousers, and bare feet
    equipment: {
      ...createStarterLoadout(GOBLIN_APPEARANCE),
      torso: { item_type_id: "leather_tunic" },
      feet: null,
    },
    // Goblins are where arrows (and, now and then, a bow) come from
    loot: [
      {
        item_type_id: "arrow",
        chance: GOBLIN_ARROW_DROP_CHANCE,
        quantity: GOBLIN_ARROW_DROP_RANGE,
      },
      { item_type_id: "hunting_bow", chance: GOBLIN_HUNTING_BOW_DROP_CHANCE },
      { item_type_id: "longbow", chance: GOBLIN_LONGBOW_DROP_CHANCE },
      { item_type_id: "iron_sword", chance: GOBLIN_IRON_SWORD_DROP_CHANCE },
    ],
  },
  evil_wizard: {
    mob_type_id: "evil_wizard",
    display_name: "Evil Wizard",
    max_health: 45,
    move_speed: 4,
    wander_speed: 1.5,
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
    ranged_attack: {
      spell_id: "fireball",
      cast_height: getSpellCastHeight(EVIL_WIZARD_APPEARANCE),
      keep_distance: 6,
    },
    appearance: EVIL_WIZARD_APPEARANCE,
    held_item_type_id: "fire_staff",
    // Its purple robes, and the pointed hat dyed to match
    equipment: {
      ...createStarterLoadout(EVIL_WIZARD_APPEARANCE),
      head: { item_type_id: "wizard_hat", color: EVIL_WIZARD_APPEARANCE.shirtColor },
    },
  },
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
