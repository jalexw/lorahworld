import { createBuildingSettingSchema, createWorldIdSchema } from "@/WorldDefinition";
import { createMovementFrictionCoefficientSchema } from "@/physics/MovementFriction";
import { createAtmosphereTypeIdSchema } from "@/Atmosphere/AtmosphereType";
import { createWeatherConditionSchema } from "@/Atmosphere/WeatherCondition";
import type { z as zod } from "zod";

export function createWorldTimeSyncEventSchema(z: typeof zod) {
  return z
    .object({
      server_time: z.number().nonnegative(),
      server_tick: z.number().nonnegative().int(),
      world: createWorldIdSchema(z),
      world_time: z
        .number()
        .nonnegative()
        .describe(
          "Milliseconds elapsed on the world's own clock (real time since the world's time epoch).",
        ),
      day_length: z
        .number()
        .positive()
        .describe("Real milliseconds for one in-game day to pass in this world."),
      // The world's movement friction rides along on the per-tick sync (like
      // day_length) so a client always predicts with the live values — on
      // join, after a world swap, and after an admin retunes them.
      ground_friction: createMovementFrictionCoefficientSchema(z).describe(
        "The world's per-second ground friction on players' horizontal velocity (0 = frictionless).",
      ),
      air_friction: createMovementFrictionCoefficientSchema(z).describe(
        "The world's per-second air friction on players' horizontal velocity (0 = frictionless).",
      ),
      // The world's atmosphere type and live weather ride on the per-tick
      // sync too: the client draws sky, fog, light and rain from them.
      atmosphere: createAtmosphereTypeIdSchema(z).describe(
        "The world's atmosphere type (fixed per world; see Atmosphere/AtmosphereType.ts).",
      ),
      weather: createWeatherConditionSchema(z).describe(
        "The world's current weather condition.",
      ),
      // Whether players may change the world's blocks, so the client never
      // starts a break or places a block the server would refuse.
      building: createBuildingSettingSchema(z).describe(
        "Whether players may place, break, till and sow in the world ('enabled' or 'disabled').",
      ),
      type: z.literal("timeSync"),
    })
    .required({
      server_time: true,
      server_tick: true,
      world: true,
      world_time: true,
      day_length: true,
      ground_friction: true,
      air_friction: true,
      atmosphere: true,
      weather: true,
      building: true,
      type: true,
    })
    .strict();
}

export type WorldTimeSyncEvent = zod.infer<
  ReturnType<typeof createWorldTimeSyncEventSchema>
>;
