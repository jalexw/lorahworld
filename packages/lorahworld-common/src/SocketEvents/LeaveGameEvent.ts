import { createUsernameSchema } from "@/player/username-schema";
import type { z as zod } from "zod";

export function createAnnouncePlayerLeftEventSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("playerLeft"),
      server_tick: z.number().nonnegative().int(),
      username: createUsernameSchema(z),
    })
    .required({
      server_tick: true,
      type: true,
      username: true,
    })
    .strict();
}

export type PlayerLeftEvent = zod.infer<
  ReturnType<typeof createAnnouncePlayerLeftEventSchema>
>;
