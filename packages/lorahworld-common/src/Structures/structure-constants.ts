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
