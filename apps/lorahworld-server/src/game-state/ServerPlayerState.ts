import { z } from "zod";
import usernameSchema from "./username-schema";

export const serverPlayerStateSchema = z
  .object({
    username: usernameSchema,
    health: z.number().nonnegative(),
    max_health: z.number(),
  })
  .required({ username: true, health: true, max_health: true })
  .strict();

export type ServerPlayerState = z.infer<typeof serverPlayerStateSchema>;
