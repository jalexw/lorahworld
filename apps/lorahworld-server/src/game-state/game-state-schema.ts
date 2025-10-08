import { z } from "zod";
import { createClientControlsInputSchema } from "@lorahworld/common/ClientControlsInput";
import { createPlayerAppearanceDefinitionSchema } from "@lorahworld/common/player";
import { serverPlayerStateSchema } from "./ServerPlayerState";

const usernameSchema = z
  .string()
  .min(1, "Username may not be empty")
  .describe("A valid UTF-8 username");

export const lorahworldServerGameStateSchema = z
  .object({
    server_time: z.number().nonnegative().int(),
    players: z.record(usernameSchema, serverPlayerStateSchema),
    users: usernameSchema.array().readonly(),
    latest_player_inputs: z
      .record(usernameSchema, createClientControlsInputSchema(z))
      .optional(),
    spawn_locations: z.record(
      usernameSchema,
      z.tuple([z.number(), z.number(), z.number()]),
    ),
    appearances: z.record(
      usernameSchema,
      createPlayerAppearanceDefinitionSchema(z),
    ),
  })
  .required({
    server_time: true,
    players: true,
    users: true,
    spawn_locations: true,
    appearances: true,
  })
  .strict();

export default lorahworldServerGameStateSchema;

export type ILorahworldServerGameState = z.infer<
  typeof lorahworldServerGameStateSchema
>;
