// HealPlayerRequest.ts
//
// The admin `healPlayer` command: restore a player's health to full. Sent as
// `healPlayer(request, ack)` and validated as this object, so the server
// never trusts the arguments. The whole exchange is the acknowledgement,
// which is a refusal for players that are not admins.
//
// `target` names the player to heal — their character name (as other
// players see it, matched case-insensitively) or their uid — and leaving it
// out heals the requester. The target may be in any world; the server finds
// the world they are playing in and runs the heal there.

import { createCharacterNameSchema } from "@/player";
import { createWorldIdSchema } from "@/WorldDefinition";
import type { z as zod } from "zod";

/** Longest player reference accepted (a character name or a uid). */
export const PLAYER_TARGET_MAX_LENGTH = 64 as const satisfies number;

/** A player reference argument: a character name or a uid. */
export function createPlayerTargetSchema(z: typeof zod) {
  return z
    .string()
    .trim()
    .min(1)
    .max(PLAYER_TARGET_MAX_LENGTH)
    .describe(
      "The player to act on: their character name (case-insensitive) or uid.",
    );
}

/** Who an accepted admin player command ended up acting on. */
export function createAdminCommandTargetSchema(z: typeof zod) {
  return z
    .object({
      uid: z.string().uuid(),
      character_name: createCharacterNameSchema(z),
      world: createWorldIdSchema(z).describe(
        "The world the player was in when the command ran.",
      ),
    })
    .strict();
}

export type AdminCommandTarget = zod.infer<
  ReturnType<typeof createAdminCommandTargetSchema>
>;

export function createHealPlayerRequestSchema(z: typeof zod) {
  return z
    .object({
      target: createPlayerTargetSchema(z)
        .optional()
        .describe("Omitted (or undefined) heals the requesting player."),
    })
    .strict();
}

export type HealPlayerRequest = zod.infer<
  ReturnType<typeof createHealPlayerRequestSchema>
>;

/**
 * Acknowledgement of a `healPlayer` command. Refused (with a reason the
 * caller can show the player) when the requester is not an admin, names a
 * player who is not online, or the target is dead / not spawned.
 */
export function createHealPlayerResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        target: createAdminCommandTargetSchema(z),
        health: z.number().nonnegative().describe("Health after the heal."),
        max_health: z.number().nonnegative(),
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

export type HealPlayerResponse = zod.infer<
  ReturnType<typeof createHealPlayerResponseSchema>
>;
