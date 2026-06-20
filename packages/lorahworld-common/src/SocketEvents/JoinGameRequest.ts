import { createPlayerAppearanceDefinitionSchema, createUsernameSchema } from "@/player";
import type { z as zod } from "zod";

export function createJoinGameRequestSchema(z: typeof zod) {
  return z
    .object({
      type: z.literal("join"),
      uid: z.string().uuid(),
      username: createUsernameSchema(z),
      appearance: createPlayerAppearanceDefinitionSchema(z).optional()
    })
    .required({
      type: true,
      uid: true,
      username: true
    })
    .strict();
}

export type JoinGameRequest = zod.infer<
  ReturnType<typeof createJoinGameRequestSchema>
>;
