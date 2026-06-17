import type { z as zod } from "zod";
import {
  createUsernameSchema,
} from "./player";
import { createWorldIdSchema } from "./WorldDefinition";

export function createJoinGameRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("join"),
      uid: z.string().uuid()
    })
    .required({
      type: true,
      uid: true
    })
    .strict();
}

export type JoinGameRequest = zod.infer<
  ReturnType<typeof createJoinGameRequestSchema>
>;
