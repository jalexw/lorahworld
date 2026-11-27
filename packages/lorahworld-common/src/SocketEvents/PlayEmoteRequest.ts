import type { z as zod } from "zod";
import { createEmoteIdSchema } from "@/Emotes/EmoteId";

/**
 * Client → server: act out an emote (see `@/Emotes`) — the emote menu, or
 * the chat's `/emote` and its shortcuts (`/wave`, `/dance`…). Discrete
 * like the combat actions. The server stamps the uid from the socket, and
 * the world announces the emote to everyone in it (`playerEmoted`) — unless
 * the player is dead, unseen (a spectator), or emoted less than a cooldown
 * ago, when it is dropped without a word.
 */
export function createPlayEmoteRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("playEmote"),
      uid: z.string().uuid(),
      emote_id: createEmoteIdSchema(z),
      timestamp: z.number().nonnegative(),
    })
    .required({
      type: true,
      uid: true,
      emote_id: true,
      timestamp: true,
    })
    .strict();
}

export type PlayEmoteRequest = zod.infer<
  ReturnType<typeof createPlayEmoteRequestSchema>
>;
