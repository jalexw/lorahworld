// OpenDungeonPortalRequest.ts
//
// The admin `openDungeonPortal` command (the chat's `/rift`): tear a rift to
// a dungeon open right beside a player — the named dungeon, or one rolled
// like any rift's — whatever the world's dungeon portal setting. Sent as
// `openDungeonPortal(request, ack)` and validated as this object; the whole
// exchange is the acknowledgement, which is a refusal for players that are
// not admins. `target` works as it does for `healPlayer`: omitted, the rift
// opens beside the requester.

import { createWorldIdSchema } from "@/WorldDefinition";
import { dungeonTypeIds } from "@/Dungeons/DungeonType";
import type { z as zod } from "zod";
import {
  createAdminCommandTargetSchema,
  createPlayerTargetSchema,
} from "./HealPlayerRequest";

export function createOpenDungeonPortalRequestSchema(z: typeof zod) {
  return z
    .object({
      dungeon_type_id: z
        .enum(dungeonTypeIds)
        .optional()
        .describe("The dungeon the rift leads to; omitted rolls one like any rift's."),
      target: createPlayerTargetSchema(z)
        .optional()
        .describe("Omitted (or undefined) opens the rift beside the requesting player."),
    })
    .strict();
}

export type OpenDungeonPortalRequest = zod.infer<
  ReturnType<typeof createOpenDungeonPortalRequestSchema>
>;

/**
 * Acknowledgement of an `openDungeonPortal` command. Refused (with a reason
 * the caller can show the player) when the requester is not an admin, names
 * a player who is not online, the player is dead or inside a dungeon, or
 * there is no level, clear ground beside them.
 */
export function createOpenDungeonPortalResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        target: createAdminCommandTargetSchema(z),
        dungeon_type_id: z.enum(dungeonTypeIds),
        dungeon_world_id: createWorldIdSchema(z).describe(
          "The dungeon world the rift leads to (created on the first step through).",
        ),
        position: z
          .tuple([z.number(), z.number(), z.number()])
          .describe("The rift's bottom cell."),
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

export type OpenDungeonPortalResponse = zod.infer<
  ReturnType<typeof createOpenDungeonPortalResponseSchema>
>;
