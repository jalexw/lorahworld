import type { z as zod } from "zod";
import { createWorldIdSchema } from "@/WorldDefinition";
import { createEmoteIdSchema } from "@/Emotes/EmoteId";

/**
 * A player acted out an emote (see `@/Emotes`), to everyone in their world
 * — the performer included: clients play its clip on that character's rig
 * (a looping one until the character moves off), turning a character who
 * stands still to face `facing_yaw` while it plays, and onlookers within
 * sight read it in the chat ("Wren waves.").
 */
export function createAnnouncePlayerEmotedEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerEmoted"),
      world: createWorldIdSchema(z),
      uid: z.string().uuid(),
      emote_id: createEmoteIdSchema(z),
      /**
       * Where the performer faced as they emoted (forward = (sin(yaw), 0,
       * cos(yaw))), in [-π, π].
       */
      facing_yaw: z.number().gte(-Math.PI).lte(Math.PI),
      server_tick: z.number().nonnegative().int(),
    })
    .required({
      type: true,
      world: true,
      uid: true,
      emote_id: true,
      facing_yaw: true,
      server_tick: true,
    })
    .strict();
}

export type AnnouncePlayerEmotedEvent = zod.infer<
  ReturnType<typeof createAnnouncePlayerEmotedEventSchema>
>;
