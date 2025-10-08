import { z } from "zod";
import usernameSchema from "./username-schema";

export const serverPlayerStateSchema = z
  .object({
    username: usernameSchema,
    position: z.tuple([z.number(), z.number(), z.number()]),
    velocity: z.tuple([z.number(), z.number(), z.number()]),
    animation: z.string(),
    alive: z.boolean(),
  })
  .required({ username: true })
  .strict();

export type ServerPlayerState = z.infer<typeof serverPlayerStateSchema>;
