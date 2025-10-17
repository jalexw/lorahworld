import { createUsernameSchema } from "@/player";
import type { z as zod } from "zod";

export function createAnnouncePlayerListEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerList"),
      server_tick: z.number().nonnegative().int(),
      players: createUsernameSchema(z)
        .array()
        .readonly()
        .describe("A list of players currently connected to the game server"),
    })
    .required({
      server_tick: true,
      type: true,
      players: true,
    })
    .strict();
}

export type AnnouncePlayerListEvent = zod.infer<
  ReturnType<typeof createAnnouncePlayerListEventSchema>
>;
