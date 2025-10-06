import type { z as zod } from "zod";
import { createPlayerAppearanceDefinitionSchema, createUsernameSchema } from "./player";

export function createJoinGameRequestSchema(z: typeof zod) {
  return z.object({
    type: z.string().refine((s): s is 'join' => s === 'join'),
    username: createUsernameSchema(z),
    appearance: createPlayerAppearanceDefinitionSchema(z),
    game_server_url: z.string().url().max(255)
  }).required({
    type: true,
    username: true,
    appearance: true,
    game_server_url: true
  }).strict()
}

export type JoinGameRequest = zod.infer<ReturnType<typeof createJoinGameRequestSchema>>
