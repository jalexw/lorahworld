/**
 * Every kind of mob that can spawn in a world. Mirrors the item type
 * registry pattern: the id union is derived from the registry keys, stats
 * live here in the common package (the server simulation is the authority),
 * and the 3D model shown for each mob type is registered client-side.
 */

import {
  getPlayerHitboxCenterHeight,
  getPlayerHitboxRadius,
} from "./character-metrics";
import { GOBLIN_APPEARANCE } from "./goblin-appearance";

export const mobTypeIds = [
  "slime",
  "imp",
  "goblin",
] as const satisfies readonly string[];

export type MobTypeId = (typeof mobTypeIds)[number];

export function isMobTypeId(value: unknown): value is MobTypeId {
  return (
    typeof value === "string" && (mobTypeIds as readonly string[]).includes(value)
  );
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
  /** Relative chance of this type being picked when a mob spawns. */
  readonly spawn_weight: number;
}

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
