// PlayerMovementMode.ts
//
// How a player's body moves each fixed step: walking under gravity against
// the terrain and the solid blocks (everyone, normally), or flying straight
// through all of it (a spectator — see `@/GameModes`). The server steps each
// player with the mode their game mode names and the client predicts with
// the same one (`IPhysicsEngine.setPlayerMovementMode`), so the two agree
// from the step the mode changes.

export const playerMovementModes = [
  "walking",
  "noclip_flight",
] as const satisfies readonly string[];

export type TPlayerMovementMode = (typeof playerMovementModes)[number];

export const DEFAULT_PLAYER_MOVEMENT_MODE =
  "walking" as const satisfies TPlayerMovementMode;

export function isPlayerMovementMode(value: unknown): value is TPlayerMovementMode {
  return (
    typeof value === "string" &&
    (playerMovementModes as readonly string[]).includes(value)
  );
}

/** A mode off the wire or a caller, with anything unknown walking. */
export function sanitizePlayerMovementMode(value: unknown): TPlayerMovementMode {
  return isPlayerMovementMode(value) ? value : DEFAULT_PLAYER_MOVEMENT_MODE;
}
