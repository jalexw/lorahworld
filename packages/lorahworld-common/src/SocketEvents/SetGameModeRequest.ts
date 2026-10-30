// SetGameModeRequest.ts
//
// The admin `setGameMode` command (the chat's `/gamemode`): put a player in
// a game mode (see @/GameModes) — survival; spectator, flying through
// everything unseen by other players, ignored by monsters and touching
// nothing; or map editor, an admin's mode for editing the map (refused for
// a target who is not an admin). The server remembers it for the player
// across worlds (a swap or a rift keeps it) until it is switched back or
// the server restarts. Sent as `setGameMode(request, ack)` and validated as
// this object; refused for players that are not admins. `target` names the
// player exactly like healPlayer's (character name or uid; omitted means
// the requester).

import type { z as zod } from "zod";
import { createGameModeIdSchema } from "@/GameModes/GameModeId";
import {
  createAdminCommandTargetSchema,
  createPlayerTargetSchema,
} from "./HealPlayerRequest";

export function createSetGameModeRequestSchema(z: typeof zod) {
  return z
    .object({
      game_mode: createGameModeIdSchema(z),
      target: createPlayerTargetSchema(z)
        .optional()
        .describe("Omitted (or undefined) acts on the requesting player."),
    })
    .required({ game_mode: true })
    .strict();
}

export type SetGameModeRequest = zod.infer<
  ReturnType<typeof createSetGameModeRequestSchema>
>;

/**
 * Acknowledgement of a `setGameMode` command: the player's game mode now
 * and before, or a refusal (with a reason the caller can show the player)
 * when the requester is not an admin or names a player who is not online.
 */
export function createSetGameModeResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        target: createAdminCommandTargetSchema(z),
        game_mode: createGameModeIdSchema(z).describe("The game mode the player is now in."),
        previous: createGameModeIdSchema(z).describe(
          "The game mode they were in (the same when nothing changed).",
        ),
      })
      .strict(),
    z
      .object({
        ok: z.literal(false),
        reason: z.string().min(1),
      })
      .strict(),
  ]);
}

export type SetGameModeResponse = zod.infer<
  ReturnType<typeof createSetGameModeResponseSchema>
>;
