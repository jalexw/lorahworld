// lobby-entry.ts
//
// What the lobby does with a player when they arrive, from the characters
// the server reports for them. Pure, so the redirect rule is testable.

import type { Character } from "@/lib/Character";

export type LobbyEntry = "loading" | "welcome" | "lobby";

/**
 * - `loading`: the server has not listed this player's characters yet.
 * - `welcome`: they own none, so this is their first time on the server (or
 *   they deleted every character) — the guided welcome flow makes one.
 * - `lobby`: they have a character to play as; show the lobby.
 */
export function resolveLobbyEntry(
  characters: readonly Character[] | null,
): LobbyEntry {
  if (characters === null) {
    return "loading";
  }
  return characters.length === 0 ? "welcome" : "lobby";
}

/** Where the lobby sends a player with no characters. */
export const FIRST_JOIN_WELCOME_HREF = "/game/welcome" as const;
