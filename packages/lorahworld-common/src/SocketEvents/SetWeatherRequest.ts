// SetWeatherRequest.ts
//
// The admin `setWeather` command: switch a loaded world's weather, or every
// loaded world's at once. Weather is live state, never persisted, so the
// command only reaches worlds with a running worker — a world that is not
// loaded starts in its atmosphere's initial weather when it next boots. The
// command is sent as positional socket arguments (`setWeather(weather,
// world?)`) but validated as this object, so the server never trusts either
// argument.

import { createWeatherConditionSchema } from "@/Atmosphere/WeatherCondition";
import { createWorldIdSchema } from "@/WorldDefinition";
import type { z as zod } from "zod";

export function createSetWeatherRequestSchema(z: typeof zod) {
  return z
    .object({
      weather: createWeatherConditionSchema(z).describe(
        "The weather condition to switch to.",
      ),
      world: createWorldIdSchema(z)
        .optional()
        .describe(
          "World to set the weather in. Omitted (or undefined) means every loaded world on the server.",
        ),
    })
    .strict();
}

export type SetWeatherRequest = zod.infer<
  ReturnType<typeof createSetWeatherRequestSchema>
>;

/**
 * Acknowledgement of a `setWeather` command. Rejections (not an admin,
 * unknown condition, world not loaded, or an atmosphere that can never have
 * that weather) carry a reason the caller can show the player. A success
 * lists the worlds actually switched, and separately the loaded worlds
 * skipped because their atmosphere cannot have the condition — so an admin
 * setting rain everywhere learns the dungeon stayed dry.
 */
export function createSetWeatherResponseSchema(z: typeof zod) {
  return z.discriminatedUnion("ok", [
    z
      .object({
        ok: z.literal(true),
        weather: createWeatherConditionSchema(z).describe(
          "The condition the worlds were switched to.",
        ),
        worlds: z
          .array(createWorldIdSchema(z))
          .describe("Ids of the loaded worlds whose weather was set."),
        unsupported_worlds: z
          .array(createWorldIdSchema(z))
          .describe(
            "Ids of loaded worlds skipped because their atmosphere can never have this weather.",
          ),
      })
      .strict(),
    z
      .object({
        ok: z.literal(false),
        reason: z.string().min(1),
      })
      .strict(),
  ]);
}

export type SetWeatherResponse = zod.infer<
  ReturnType<typeof createSetWeatherResponseSchema>
>;
