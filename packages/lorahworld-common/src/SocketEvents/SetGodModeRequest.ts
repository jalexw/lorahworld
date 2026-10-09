// SetGodModeRequest.ts
//
// The admin `setGodMode` command (the chat's `/god`): make a player
// invulnerable — nothing that hurts players (a monster's blow, a spell, an
// arrow) takes any of their health — or mortal again. `enabled` sets it;
// omitted, it toggles. The server remembers it for the player across
// worlds (a rift into a dungeon keeps it) until it is turned off or the
// server restarts. Sent as `setGodMode(request, ack)` and validated as this
// object; refused for players that are not admins. `target` names the
// player exactly like healPlayer's (character name or uid; omitted means
// the requester).

import type { z as zod } from "zod";
import {
  createAdminCommandTargetSchema,
  createPlayerTargetSchema,
} from "./HealPlayerRequest";

export function createSetGodModeRequestSchema(z: typeof zod) {
  return z
    .object({
      target: createPlayerTargetSchema(z)
        .optional()
        .describe("Omitted (or undefined) acts on the requesting player."),
      enabled: z
        .boolean()
        .optional()
        .describe("On or off; omitted toggles the player's god mode."),
    })
    .strict();
}

export type SetGodModeRequest = zod.infer<
  ReturnType<typeof createSetGodModeRequestSchema>
>;

/**
 * Acknowledgement of a `setGodMode` command: whether the player is now in
 * god mode, or a refusal (with a reason the caller can show the player)
 * when the requester is not an admin or names a player who is not online.
 */
export function createSetGodModeResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        target: createAdminCommandTargetSchema(z),
        enabled: z.boolean().describe("Whether the player is now invulnerable."),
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

export type SetGodModeResponse = zod.infer<
  ReturnType<typeof createSetGodModeResponseSchema>
>;
