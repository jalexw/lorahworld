import { z } from "zod";
import createUsernameSchema from "@/player/username-schema";

export const serverPlayerStateSchema = z
  .object({
    username: createUsernameSchema(z),
    health: z.number().nonnegative(),
    max_health: z.number(),
  })
  .required({ username: true, health: true, max_health: true })
  .strict();

export type ServerPlayerState = z.infer<typeof serverPlayerStateSchema>;
