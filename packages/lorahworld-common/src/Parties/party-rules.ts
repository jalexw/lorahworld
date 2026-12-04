// party-rules.ts
//
// The numbers a party lives by. The server keeps them (the party book on
// its main thread, the worlds' shared quest credit); the client reads them
// to word its hints ("parties of up to 5").

/** The most players one party holds, its leader included. */
export const MAX_PARTY_SIZE = 5 as const satisfies number;

/** How long an invitation stands before it lapses unanswered. */
export const PARTY_INVITE_TTL_MS = 60_000 as const satisfies number;

/**
 * How long a member who lost every connection is kept in the party, so a
 * dropped connection or a reload does not cost them their place. Back
 * within it, they carry on as if they had never gone.
 */
export const PARTY_OFFLINE_GRACE_MS = 120_000 as const satisfies number;

/**
 * How near (in blocks, between their feet) a party member must stand to
 * share a kill another member made: its credit toward the quests they
 * carry. Members further off, or in another world, have no part in it.
 */
export const PARTY_SHARE_RADIUS = 48 as const satisfies number;
