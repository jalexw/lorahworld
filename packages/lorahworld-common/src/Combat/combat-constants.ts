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
// the spell registry, `Spell.ts`. Where a cast leaves the caster's body —
// the cast height — is a property of the caster's rig rather than of any
// one spell: derive it through `getSpellCastHeight` (character-metrics.ts),
// which reads the chest off the rig the caster's appearance is drawn on.

/**
 * How far in front of the caster (along the aim direction) a spell's
 * projectile spawns, so it does not immediately collide with the caster.
 */
export const SPELL_CAST_FORWARD_OFFSET = 0.7 as const satisfies number;

/** Mana restored per second for living players. */
export const MANA_REGEN_PER_SECOND = 8 as const satisfies number;

// The player hitbox is a sphere spanning the rig from the ankles to the
// neck, derived per player from the rig their appearance is drawn on and
// their height — see `getPlayerHitboxRadius` / `getPlayerHitboxCenterHeight`
// in character-metrics.ts.

/**
 * Hostile mob population cap per world (a structure's garrison counts
 * towards it, like any other monster).
 */
export const MAX_HOSTILE_MOBS_PER_WORLD = 10 as const satisfies number;

/**
 * Passive mob (animal) population cap per world. Kept apart from the
 * monsters' cap, so the day's deer never crowd the night's monsters out of
 * the world (or the other way round).
 */
export const MAX_PASSIVE_MOBS_PER_WORLD = 6 as const satisfies number;

/** How often the world tries to spawn a mob (when below the cap). */
export const MOB_SPAWN_INTERVAL_SECONDS = 4 as const satisfies number;

/**
 * Mobs spawn in a ring around a random living player — and never nearer
 * than the inner radius to *any* living player. The inner radius sits
 * beyond every ambient mob's aggro radius, so a fresh spawn wanders into
 * view rather than charging out of thin air at your side; the outer one
 * stays inside the default render distance (5 chunks of 10 units) and well
 * short of `MOB_DESPAWN_DISTANCE`.
 */
export const MOB_SPAWN_MIN_RADIUS = 24 as const satisfies number;
export const MOB_SPAWN_MAX_RADIUS = 40 as const satisfies number;

/**
 * How many spots in the ring a spawn attempt tries before giving up (a spot
 * too close to another player is skipped), so crowded servers do not stall
 * spawning altogether.
 */
export const MOB_SPAWN_PLACEMENT_ATTEMPTS = 8 as const satisfies number;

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

/**
 * By daylight, a creature of the dark (a mob that only spawns in darkness,
 * not a structure's guard) this far from every player counts as distant —
 * the daytime counterpart of `MOB_DESPAWN_DISTANCE` — so the night's
 * monsters melt away at dawn once nobody is fighting them, rather than
 * roaming the countryside all day. Anything chasing a player is inside its
 * aggro radius, well within this, so a fight in progress is never cut short.
 */
export const MOB_DAYLIGHT_DESPAWN_DISTANCE =
  MOB_SPAWN_MIN_RADIUS satisfies number;

/**
 * How long a passive mob (an animal) runs from whatever hurt it before it
 * calms down and goes back to grazing. Another hit starts it over.
 */
export const MOB_FLEE_SECONDS = 4 as const satisfies number;

/** Wandering mobs pick a new heading every so often (random in this range). */
export const MOB_WANDER_CHANGE_MIN_SECONDS = 2 as const satisfies number;
export const MOB_WANDER_CHANGE_MAX_SECONDS = 5 as const satisfies number;

/**
 * How far off straight down a barrage called from the sky (Starfall,
 * Hailstorm) slants as it falls (radians) — every drop of one shower along
 * the same heading, as rain driven by the wind.
 */
export const SKY_BARRAGE_SLANT = 0.3 as const satisfies number;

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
