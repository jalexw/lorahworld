// dungeon-constants.ts
//
// The tuning of dungeon rifts in the overworld: how often one may open near
// the players, how many may stand open at once, how long each lasts, and
// how far from a player it appears (inside the streamed chunks, so the
// player can see it — and well clear of them, so it does not open on top of
// anyone).

/** How often an overworld that allows rifts considers opening one. */
export const DUNGEON_PORTAL_SPAWN_INTERVAL_SECONDS = 60 as const satisfies number;
/** The chance each consideration actually opens a rift (room permitting). */
export const DUNGEON_PORTAL_SPAWN_CHANCE = 0.4 as const satisfies number;
/** The most rifts a world has open at once. */
export const MAX_OPEN_DUNGEON_PORTALS = 2 as const satisfies number;
/** How long a rift stays open before it closes by itself. */
export const DUNGEON_PORTAL_LIFETIME_SECONDS = 20 * 60;
/** The ring around a player a rift opens in (horizontal distance). */
export const DUNGEON_PORTAL_SPAWN_MIN_RADIUS = 12 as const satisfies number;
export const DUNGEON_PORTAL_SPAWN_MAX_RADIUS = 28 as const satisfies number;
/** How many spots are tried per rift before giving up until next time. */
export const DUNGEON_PORTAL_PLACEMENT_ATTEMPTS = 16 as const satisfies number;
