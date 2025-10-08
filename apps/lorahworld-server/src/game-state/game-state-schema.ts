import { z } from "zod";
import { createClientControlsInputSchema } from "@lorahworld/common/ClientControlsInput";
import { createPlayerAppearanceDefinitionSchema } from "@lorahworld/common/player";
import { serverPlayerStateSchema } from "./ServerPlayerState";
import { serverPlayerMovementDataSchema } from "./ServerPlayerMovementData";

const usernameSchema = z
  .string()
  .min(1, "Username may not be empty")
  .describe("A valid UTF-8 username");

const validServerTickSchema = z.number().nonnegative().int();

export const lorahworldServerGameStateSchema = z
  .object({
    server_time: validServerTickSchema,
    users: usernameSchema.array().readonly(),
    latest_player_inputs: z
      .record(usernameSchema, createClientControlsInputSchema(z))
      .optional(),
    player_spawn_locations: z.record(
      usernameSchema,
      z.tuple([z.number(), z.number(), z.number()]),
    ),
    player_appearances: z.record(
      usernameSchema,
      createPlayerAppearanceDefinitionSchema(z),
    ),
    player_positions: z.record(usernameSchema, serverPlayerMovementDataSchema),
    player_scheduled_spawns: z.record(usernameSchema, validServerTickSchema),
    player_states: z.record(usernameSchema, serverPlayerStateSchema),
    player_last_death: z.record(usernameSchema, validServerTickSchema)
  })
  .required({
    server_time: true,
    users: true,
    player_appearances: true,
    player_positions: true,
    player_spawn_locations: true,
    player_scheduled_spawns: true,
    player_states: true,
  })
  .strict();

export default lorahworldServerGameStateSchema;

export type ILorahworldServerGameState = z.infer<
  typeof lorahworldServerGameStateSchema
>;
