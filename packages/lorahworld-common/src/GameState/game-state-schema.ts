import type { z as zod } from "zod";
import { createClientControlsInputSchema } from "@/ClientControlsInput";
import {
  createPlayerAppearanceDefinitionSchema,
  createUsernameSchema,
} from "@/player";
import { serverPlayerStateSchema } from "./ServerPlayerState";
import { serverPlayerMovementDataSchema } from "./ServerPlayerMovementData";
import TerrainMap from "@/world/TerrainMap";

export function createLorahworldGameStateSchema(z: typeof zod) {
  const validServerTickSchema = z.number().nonnegative().int();

  const usernameSchema = createUsernameSchema(z);

  const lorahworldServerGameStateSchema = z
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
      player_positions: z.record(
        usernameSchema,
        serverPlayerMovementDataSchema,
      ),
      player_scheduled_spawns: z.record(usernameSchema, validServerTickSchema),
      player_states: z.record(usernameSchema, serverPlayerStateSchema),
      player_last_death: z.record(usernameSchema, validServerTickSchema),
      terrain: TerrainMap.schema(z),
    })
    .required({
      server_time: true,
      users: true,
      player_appearances: true,
      player_positions: true,
      player_spawn_locations: true,
      player_scheduled_spawns: true,
      player_states: true,
      terrain: true,
    })
    .strict();
  return lorahworldServerGameStateSchema;
}

export default createLorahworldGameStateSchema;

export type ILorahworldServerGameState = zod.infer<
  ReturnType<typeof createLorahworldGameStateSchema>
>;
