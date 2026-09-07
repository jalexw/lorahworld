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

// Per-spell tuning (mana cost, cooldown, projectile damage/speed) lives in
// the spell registry, `Spell.ts`. The two constants below describe where a
// cast leaves the caster's body, which is a property of the caster rather
// than of any one spell.

/**
 * Height above the caster's feet that a spell is launched from, for the
 * classic rig (appearance height scale 1). A specific caster's cast height
 * is this times their appearance's height scale — derive it through
 * `getSpellCastHeight` (character-metrics.ts) rather than reading this
 * constant directly.
 */
export const SPELL_CAST_HEIGHT = 1.6 as const satisfies number;

/**
 * How far in front of the caster (along the aim direction) a spell's
 * projectile spawns, so it does not immediately collide with the caster.
 */
export const SPELL_CAST_FORWARD_OFFSET = 0.7 as const satisfies number;

/** Mana restored per second for living players. */
export const MANA_REGEN_PER_SECOND = 8 as const satisfies number;

/**
 * Player hitbox approximated as a sphere: the classic rig stands ~2.2 units
 * tall with its position at the feet, so the sphere sits at chest height and
 * covers most of the body. These are the scale-1 measurements — a specific
 * player's hitbox is these times their appearance's height scale (derive
 * through `getPlayerHitboxRadius` / `getPlayerHitboxCenterHeight` in
 * character-metrics.ts), so the sphere stays proportional to the body the
 * client actually draws.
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

/**
 * A mob farther than this (horizontally) from every player in the world is
 * "distant": nobody is around to fight it, so it is living on borrowed time.
 * Sits beyond the default chunk render distance (5 chunks of 10 units) and
 * far outside the spawn ring and every aggro radius, so a mob only counts as
 * distant once its player has genuinely walked away from it, and a mob you
 * can still see on the horizon is never culled in front of you.
 *
 * Only worlds whose `mob_despawning` setting is `distant` cull mobs at all
 * (see `WorldDefinition.ts`); `never` worlds keep them until killed.
 */
export const MOB_DESPAWN_DISTANCE = 72 as const satisfies number;

/**
 * How long a mob must stay distant from every player, without interruption,
 * before a `distant` world despawns it (freeing its slot under the mob cap
 * for a spawn near whoever is actually playing). Coming back within
 * `MOB_DESPAWN_DISTANCE` resets the timer.
 */
export const MOB_DESPAWN_AFTER_SECONDS = 30 as const satisfies number;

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
