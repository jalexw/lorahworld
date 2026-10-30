// GameModeId.ts
//
// Every game mode a player can be in. A game mode is how a player takes
// part in the world — survival, the ordinary way; spectator, flying
// through everything unseen and untouched; or map editor, an admin
// shaping the world with the map editor's tools — kept per player in the
// world's state (`player_game_modes`) and switched by an admin's `/gamemode`.
// Adding one is an id here and a definition in `game-modes/`; the
// simulation reads the definition's flags, never the id, and the wire, the
// chat command and the wiki walk the registry. Ids are sent to clients,
// never persisted.

import type { z as zod } from "zod";

export const gameModeIds = [
  "survival",
  "spectator",
  "map-editor",
] as const satisfies readonly string[];

export type GameModeId = (typeof gameModeIds)[number];

/** The game mode every player is in until an admin says otherwise. */
export const DEFAULT_GAME_MODE_ID = "survival" as const satisfies GameModeId;

export function isGameModeId(value: unknown): value is GameModeId {
  return (
    typeof value === "string" &&
    (gameModeIds as readonly string[]).includes(value)
  );
}

export function createGameModeIdSchema(z: typeof zod) {
  return z.enum(gameModeIds);
}
