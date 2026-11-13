import { describe, expect, test } from "bun:test";
import {
  createDefaultGameState,
  type ILorahworldServerGameState,
  isValidGameState,
} from "@lorahworld/common/GameState";
import { getAtmosphereTypeDefinition } from "@lorahworld/common/Atmosphere";
import gameTick from "./game-tick";
import ServerConfigLoader from "@/tests/test-config";
import type { ILogger } from "@lorahworld/common/ILogger";
import { DEFAULT_WORLD_ID } from "@lorahworld/common/WorldDefinition";
import createNoOpGameTickStateBroadcaster from "@/tests/NoOpGameTickStateBroadcaster";
import type { WorldTimeSyncEvent } from "@lorahworld/common/SocketEvents";
import type { TGameTickInput } from "./TGameTickInput";

const server_config = ServerConfigLoader.load();

const logger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: () => {},
  error: console.error,
};

function tick(
  state: ILorahworldServerGameState,
  inputs: readonly TGameTickInput[] = [],
): { state: ILorahworldServerGameState; timeSyncs: WorldTimeSyncEvent[] } {
  const timeSyncs: WorldTimeSyncEvent[] = [];
  const result = gameTick({
    state,
    inputs,
    server_config,
    world_id: DEFAULT_WORLD_ID,
    world_time_epoch_ms: Date.now(),
    broadcaster: createNoOpGameTickStateBroadcaster({
      timeSync: (e) => timeSyncs.push(e),
    }),
    logger,
  });
  expect(isValidGameState(result.state)).toBeTrue();
  return { state: result.state, timeSyncs };
}

describe("Game tick world atmosphere and weather", () => {
  test("timeSync announces the world's atmosphere and weather from the game state", () => {
    const { timeSyncs } = tick(
      createDefaultGameState(DEFAULT_WORLD_ID, {
        atmosphere: "overworld",
        weather: "cloudy",
      }),
    );
    expect(timeSyncs).toHaveLength(1);
    expect(timeSyncs[0]!.atmosphere).toBe("overworld");
    expect(timeSyncs[0]!.weather).toBe("cloudy");
  });

  test("a world created without settings is a clear overworld", () => {
    const { timeSyncs } = tick(createDefaultGameState(DEFAULT_WORLD_ID));
    expect(timeSyncs[0]!.atmosphere).toBe("overworld");
    expect(timeSyncs[0]!.weather).toBe("clear");
  });

  test("the first tick of an overworld schedules the end of its weather spell", () => {
    const { state } = tick(createDefaultGameState(DEFAULT_WORLD_ID));
    const overworld = getAtmosphereTypeDefinition("overworld");
    expect(state.next_weather_change_tick).toBeGreaterThanOrEqual(
      overworld.weather.min_spell_seconds * server_config.tickrate,
    );
    expect(state.next_weather_change_tick).toBeLessThanOrEqual(
      overworld.weather.max_spell_seconds * server_config.tickrate + 1,
    );
  });

  test("a spell that is up rolls the weather forward to a condition the atmosphere allows", () => {
    const initial = createDefaultGameState(DEFAULT_WORLD_ID, { weather: "rain" });
    initial.next_weather_change_tick = 0;
    const { state, timeSyncs } = tick(initial);
    // gameTick rolls with Math.random, so accept whatever rain may roll to
    const allowed: string[] = Object.entries(
      getAtmosphereTypeDefinition("overworld").weather.transitions.rain ?? {},
    )
      .filter(([, weight]) => (weight ?? 0) > 0)
      .map(([condition]) => condition);
    expect(allowed).toContain(state.weather);
    expect(timeSyncs[0]!.weather).toBe(state.weather);
    expect(state.next_weather_change_tick).toBeGreaterThan(0);
  });

  test("a cavern never schedules weather and stays clear", () => {
    const { state, timeSyncs } = tick(
      createDefaultGameState("dungeon", { atmosphere: "cavern" }),
    );
    expect(state.atmosphere).toBe("cavern");
    expect(state.weather).toBe("clear");
    expect(state.next_weather_change_tick).toBeUndefined();
    expect(timeSyncs[0]!.atmosphere).toBe("cavern");
    expect(timeSyncs[0]!.weather).toBe("clear");
  });

  test("an admin setWeather input switches the weather that same tick", () => {
    const { state, timeSyncs } = tick(createDefaultGameState(DEFAULT_WORLD_ID), [
      { type: "setWeather", weather: "rain" },
    ]);
    expect(state.weather).toBe("rain");
    expect(timeSyncs[0]!.weather).toBe("rain");
    // ...and starts a fresh spell rather than inheriting the old schedule
    expect(state.next_weather_change_tick).toBeGreaterThan(state.server_tick);
  });

  test("an admin setWeather a cavern cannot have is ignored", () => {
    const { state } = tick(createDefaultGameState("dungeon", { atmosphere: "cavern" }), [
      { type: "setWeather", weather: "rain" },
    ]);
    expect(state.weather).toBe("clear");
    expect(state.next_weather_change_tick).toBeUndefined();
  });
});
