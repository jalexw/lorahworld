// Shared combat tuning. The server simulation is the authority for all of
// these, but the client reads them too (for local cooldown gating, aim
// origins, and HUD affordances), so they live in the common package.

/** Damage dealt by one melee swing of a held stick. */
export const MELEE_ATTACK_DAMAGE = 10 as const satisfies number;

/** How far (horizontally) a melee swing reaches from the attacker. */
export const MELEE_ATTACK_RANGE = 2.5 as const satisfies number;

/**
 * Total horizontal width of the melee swing arc, centred on the attacker's
 * facing yaw. Targets outside this wedge are not hit.
 */
export const MELEE_ATTACK_ARC_RADIANS = ((2 * Math.PI) / 3) satisfies number;

/**
 * Maximum height difference between attacker and target for a melee swing to
 * connect, so swings don't hit targets far above or below a cliff edge.
 */
export const MELEE_ATTACK_VERTICAL_REACH = 3.0 as const satisfies number;

/** Minimum time between melee swings. */
export const MELEE_ATTACK_COOLDOWN_SECONDS = 0.5 as const satisfies number;

/** Mana spent casting one fireball. */
export const FIREBALL_MANA_COST = 25 as const satisfies number;

/** Damage dealt by a fireball on a direct hit. */
export const FIREBALL_DAMAGE = 25 as const satisfies number;

/** Fireball flight speed in world units per second (straight-line flight). */
export const FIREBALL_SPEED = 25 as const satisfies number;

/** Minimum time between fireball casts. */
export const FIREBALL_COOLDOWN_SECONDS = 1.0 as const satisfies number;

/** A fireball that hits nothing fizzles out after this long. */
export const FIREBALL_LIFETIME_SECONDS = 2.5 as const satisfies number;

/** Collision radius of the fireball projectile itself. */
export const FIREBALL_HIT_RADIUS = 0.45 as const satisfies number;

/** Height above the caster's feet that a fireball is launched from. */
export const FIREBALL_CAST_HEIGHT = 1.6 as const satisfies number;

/**
 * How far in front of the caster (along the aim direction) the fireball
 * spawns, so it does not immediately collide with the caster.
 */
export const FIREBALL_CAST_FORWARD_OFFSET = 0.7 as const satisfies number;

/** Mana restored per second for living players. */
export const MANA_REGEN_PER_SECOND = 8 as const satisfies number;

/**
 * Player hitbox approximated as a sphere: the character model stands ~2.2
 * units tall with its position at the feet, so the sphere sits at chest
 * height and covers most of the body.
 */
export const PLAYER_HITBOX_RADIUS = 0.9 as const satisfies number;
export const PLAYER_HITBOX_CENTER_HEIGHT = 1.1 as const satisfies number;

/** Mob population cap per world. */
export const MAX_MOBS_PER_WORLD = 10 as const satisfies number;

/** How often the world tries to spawn a mob (when below the cap). */
export const MOB_SPAWN_INTERVAL_SECONDS = 4 as const satisfies number;

/** Mobs spawn in a ring around a random living player. */
export const MOB_SPAWN_MIN_RADIUS = 10 as const satisfies number;
export const MOB_SPAWN_MAX_RADIUS = 22 as const satisfies number;

/** Wandering mobs pick a new heading every so often (random in this range). */
export const MOB_WANDER_CHANGE_MIN_SECONDS = 2 as const satisfies number;
export const MOB_WANDER_CHANGE_MAX_SECONDS = 5 as const satisfies number;

/**
 * Convert a duration in seconds to a whole number of server ticks (at least
 * one, so cooldowns can never round down to "free").
 */
export function secondsToTicks(seconds: number, tickrate: number): number {
  if (!Number.isFinite(seconds) || seconds < 0) {
    throw new TypeError("Expected 'seconds' to be a non-negative number!");
  }
  if (!Number.isFinite(tickrate) || tickrate <= 0) {
    throw new TypeError("Expected 'tickrate' to be a positive number!");
  }
  return Math.max(1, Math.round(seconds * tickrate));
}
