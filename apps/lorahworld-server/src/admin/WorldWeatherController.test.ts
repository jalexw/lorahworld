import { describe, expect, test } from "bun:test";
import type { ILogger } from "@lorahworld/common/ILogger";
import type { WeatherCondition } from "@lorahworld/common/Atmosphere";
import type { WorldManager } from "@/world/WorldManager";
import { WorldWeatherController } from "./WorldWeatherController";

const ADMIN_UID = "11111111-1111-1111-1111-111111111111" as const;

const noopLogger: ILogger = {
  log: () => {},
  verbose: () => {},
  warn: () => {},
  error: () => {},
};

/**
 * A fake WorldManager: 'lorahworld' is a loaded overworld, 'dungeon' a
 * loaded cavern (which can only ever be clear), and anything else is not
 * loaded.
 */
function setup() {
  const applied: { world_id: string; weather: WeatherCondition }[] = [];
  const worlds = {
    listLoadedWorldIds: (): readonly string[] => ["lorahworld", "dungeon"],
    setWorldWeather: (
      world_id: string,
      weather: WeatherCondition,
    ): "applied" | "unsupported" | "not_loaded" => {
      if (world_id === "lorahworld") {
        applied.push({ world_id, weather });
        return "applied";
      }
      if (world_id === "dungeon") {
        if (weather === "clear") {
          applied.push({ world_id, weather });
          return "applied";
        }
        return "unsupported";
      }
      return "not_loaded";
    },
  } as unknown as WorldManager;
  const controller = new WorldWeatherController({ worlds, logger: noopLogger });
  return { controller, applied };
}

describe("WorldWeatherController", () => {
  test("sets a named loaded world's weather", () => {
    const { controller, applied } = setup();
    const result = controller.setWorldWeather({
      weather: "rain",
      world: "lorahworld",
      admin_uid: ADMIN_UID,
    });
    expect(result).toEqual({ applied: ["lorahworld"], unsupported: [], not_loaded: [] });
    expect(applied).toEqual([{ world_id: "lorahworld", weather: "rain" }]);
  });

  test("targets every loaded world when none is named, skipping atmospheres that cannot have it", () => {
    const { controller, applied } = setup();
    const result = controller.setWorldWeather({
      weather: "rain",
      admin_uid: ADMIN_UID,
    });
    expect(result).toEqual({
      applied: ["lorahworld"],
      unsupported: ["dungeon"],
      not_loaded: [],
    });
    expect(applied).toEqual([{ world_id: "lorahworld", weather: "rain" }]);
  });

  test("a condition every loaded world can have reaches all of them", () => {
    const { controller } = setup();
    const result = controller.setWorldWeather({
      weather: "clear",
      world: null,
      admin_uid: ADMIN_UID,
    });
    expect(result.applied).toEqual(["lorahworld", "dungeon"]);
    expect(result.unsupported).toEqual([]);
  });

  test("reports a world that is not loaded rather than persisting anything", () => {
    const { controller, applied } = setup();
    const result = controller.setWorldWeather({
      weather: "cloudy",
      world: "somewhere_else",
      admin_uid: ADMIN_UID,
    });
    expect(result).toEqual({ applied: [], unsupported: [], not_loaded: ["somewhere_else"] });
    expect(applied).toHaveLength(0);
  });

  test("a cavern asked for rain is reported as unsupported", () => {
    const { controller } = setup();
    const result = controller.setWorldWeather({
      weather: "rain",
      world: "dungeon",
      admin_uid: ADMIN_UID,
    });
    expect(result).toEqual({ applied: [], unsupported: ["dungeon"], not_loaded: [] });
  });
});
