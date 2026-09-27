// setWeather.ts
//
// Admin command: switch a world's weather (or every loaded world's when none
// is named). Weather is live state, so unloaded worlds are simply reported as
// such, and a world whose atmosphere cannot have the condition is skipped
// and named in the acknowledgement.

import { z } from "zod";
import {
  createSetWeatherRequestSchema,
  type SetWeatherResponse,
} from "@lorahworld/common/SocketEvents";
import {
  isValidWeatherCondition,
  WEATHER_CONDITIONS,
} from "@lorahworld/common/Atmosphere";
import { createAdminCommandHandler } from "../admin-command";
import type { TSocketEventHandler } from "../SocketEventHandler";
import { readWorldSettingRequest } from "./world-setting-request";

const setWeather: TSocketEventHandler<"setWeather"> = createAdminCommandHandler({
  event: "setWeather",
  readRequest: readWorldSettingRequest("weather"),
  schema: createSetWeatherRequestSchema(z),
  invalidRequestReason: ([weather]: readonly unknown[]): string =>
    typeof weather === "string" && !isValidWeatherCondition(weather)
      ? `Unknown weather '${weather}': expected one of ${WEATHER_CONDITIONS.join(", ")}.`
      : "Invalid setWeather request.",
  notAdminReason: "Only admins can set the weather.",
  failureReason: "Failed to set the weather.",
  run: (request, { context, uid }): SetWeatherResponse => {
    const result = context.worldWeather.setWorldWeather({
      weather: request.weather,
      world: request.world ?? null,
      admin_uid: uid,
    });
    if (result.applied.length === 0) {
      if (request.world && result.not_loaded.length > 0) {
        return {
          ok: false,
          reason: `World '${request.world}' is not loaded; weather only applies to running worlds.`,
        };
      }
      if (result.unsupported.length > 0) {
        return {
          ok: false,
          reason: `${result.unsupported.join(", ")} cannot have ${request.weather} weather (its atmosphere does not allow it).`,
        };
      }
      return {
        ok: false,
        reason: "There are no loaded worlds to set the weather in.",
      };
    }
    return {
      ok: true,
      weather: request.weather,
      worlds: [...result.applied],
      unsupported_worlds: [...result.unsupported],
    };
  },
});

export default setWeather;
