/**
 * Every stat a character has. Adding a stat is an entry here plus its
 * definition in {@link PLAYER_STATS} (`player-stat-registry.ts`) — the stats
 * schema, the default stat block, the inventory menu's character sheet and
 * the wiki's stats page all walk this list, so nothing else needs to change
 * for a new stat to exist, be synced to clients and be documented.
 *
 * What a stat *does* is a separate matter: the modifier helpers in
 * `stat-modifiers.ts` read specific stats, and a spell names the magic stat
 * that governs it in its registry entry (`governing_stat`).
 */
export const playerStatIds = [
  "attack",
  "defense",
  "speed",
  "stamina",
  "fire_magic",
  "water_magic",
  "wind_magic",
  "earth_magic",
  "life_magic",
  "arcane_magic",
  "frost_magic",
  "enchantment",
] as const satisfies readonly string[];

export type PlayerStatId = (typeof playerStatIds)[number];

export function isPlayerStatId(value: unknown): value is PlayerStatId {
  return (
    typeof value === "string" &&
    (playerStatIds as readonly string[]).includes(value)
  );
}
