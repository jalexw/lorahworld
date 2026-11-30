// Shared structure tuning read by the server's garrison step and the
// wiki (per-structure numbers live on each registry entry).

/**
 * How often the world checks whether a player has come near a structure
 * whose garrison should appear. A structure's guards are rolled on this
 * cadence rather than every tick: the planner is cheap but not free, and a
 * second or two of delay before the goblins notice you reads as natural.
 */
export const STRUCTURE_GARRISON_CHECK_INTERVAL_SECONDS = 1.5 as const satisfies number;

/**
 * How far (horizontally) a structure's guard wanders from its post before
 * it turns back for home. Guards chase anyone inside their aggro radius as
 * far as the chase takes them; this only leashes the aimless wandering, so
 * a camp is never found deserted because its goblins strolled off.
 */
export const STRUCTURE_GUARD_LEASH_RADIUS = 8 as const satisfies number;

/**
 * How many chunks of quiet starting land the generator keeps between the
 * world spawn and any structure that posts a garrison of hostile mobs.
 * Every structure so far is guarded, so this is the radius of the peaceful
 * lands a new player begins in: they can find their feet, gather and build
 * without a camp of goblins or a pair of evil wizards a short walk away,
 * and going looking for one is a deliberate expedition. (Ordinary wandering
 * mobs still spawn near spawn — this only holds back the structures.)
 */
export const HOSTILE_STRUCTURE_SPAWN_EXCLUSION_CHUNKS = 50 as const satisfies number;

/**
 * How many chunks from the world spawn the generator keeps the abandoned
 * castles: they hold no garrison, but they are landmarks worth a journey
 * (and full of loot), so none stands within sight of where a new player
 * begins — far enough out that finding one means setting off to explore.
 */
export const ABANDONED_CASTLE_SPAWN_EXCLUSION_CHUNKS = 16 as const satisfies number;

/**
 * How many chunks from the world spawn the generator keeps the villages it
 * rolls: the spawn town is the first a new player sees, and the next one
 * lies a walk away — out past the town's fields, not on top of them.
 */
export const VILLAGE_SPAWN_EXCLUSION_CHUNKS = 12 as const satisfies number;
