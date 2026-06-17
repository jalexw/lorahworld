import { z } from "zod";

export const serverPlayerStateSchema = z
  .object({
    uid: z.string().uuid(),
    health: z.number().nonnegative(),
    max_health: z.number(),
  })
  .required({ uid: true, health: true, max_health: true })
  .strict();

export type ServerPlayerState = z.infer<typeof serverPlayerStateSchema>;
