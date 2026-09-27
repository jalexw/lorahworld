// /weather — set the weather (admin). Weather is live state: only loaded
// worlds are affected, and a world whose atmosphere cannot have the
// condition (a cavern) is skipped and named in the result.

import type { SetWeatherResponse } from "@lorahworld/common/SocketEvents";
import {
  isValidWeatherCondition,
  WEATHER_CONDITIONS,
} from "@lorahworld/common/Atmosphere";
import type { WorldId } from "@lorahworld/common/WorldDefinition";
import type { IChatCommandDefinition } from "../ChatCommandDefinition";
import {
  CHAT_COMMAND_ACK_TIMEOUT_MS,
  reportAcknowledgement,
} from "../acknowledged-command";

const WEATHER_USAGE: string = `/weather <${WEATHER_CONDITIONS.join("|")}> [world]`;

const weather: IChatCommandDefinition = {
  usage: WEATHER_USAGE,
  description: "Set the weather (every loaded world unless one is named).",
  adminOnly: true,
  run: (args, { connection, addSystemMessage }): void => {
    const [rawWeather, world] = args;
    if (!rawWeather) {
      addSystemMessage(`Usage: ${WEATHER_USAGE}`);
      return;
    }
    const condition: string = rawWeather.toLowerCase();
    if (!isValidWeatherCondition(condition)) {
      addSystemMessage(
        `'${rawWeather}' is not a weather condition: expected one of ${WEATHER_CONDITIONS.join(", ")}.`,
      );
      return;
    }
    reportAcknowledgement<SetWeatherResponse>(
      connection.setWeather(
        condition,
        world as WorldId | undefined,
        CHAT_COMMAND_ACK_TIMEOUT_MS,
      ),
      addSystemMessage,
      {
        refused: "Could not set the weather",
        failed: "Setting the weather failed",
        accepted: (response) =>
          `Set the weather to ${response.weather} in ${response.worlds.join(", ")}.` +
          (response.unsupported_worlds.length > 0
            ? ` Skipped ${response.unsupported_worlds.join(", ")}: atmosphere cannot have ${response.weather}.`
            : ""),
      },
    );
  },
};

export default weather;
