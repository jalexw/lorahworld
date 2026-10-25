import { describe, expect, test } from "bun:test";
import type { WorldTimeSyncEvent } from "@lorahworld/common/SocketEvents";
import type { WeatherCondition } from "@lorahworld/common/Atmosphere";
import { createAtmosphereFrame } from "./atmosphere-frame-instance";
import {
  UNDERWATER_FOG_FAR,
  advanceAtmosphereFrame,
  createAtmosphereFrameState,
  type IAtmosphereFrameInputs,
} from "./advance-atmosphere-frame";
import { worldSeed } from "./atmosphere-hash";
import type { IAtmosphereFrame } from "./atmosphere-frame";

const DAY = 600_000;

function timeSync(phase: number, weather: WeatherCondition = "clear", day = 0): WorldTimeSyncEvent {
  return {
    world: "lorahworld",
    server_tick: 1,
    world_time: (day + phase) * DAY,
    day_length: DAY,
    atmosphere: "overworld",
    weather,
  } as unknown as WorldTimeSyncEvent;
}

function inputs(overrides: Partial<IAtmosphereFrameInputs> = {}): IAtmosphereFrameInputs {
  return {
    world: "lorahworld",
    time_sync: timeSync(0.25),
    view_distance: 50,
    camera_ground: "GRASS",
    camera_ground_height: 2,
    underwater: false,
    delta: 1 / 60,
    elapsed: 1,
    ...overrides,
  } as IAtmosphereFrameInputs;
}

function setup(): { frame: IAtmosphereFrame; run: (o?: Partial<IAtmosphereFrameInputs>, frames?: number) => void } {
  const frame = createAtmosphereFrame();
  const state = createAtmosphereFrameState(frame);
  let elapsed = 0;
  return {
    frame,
    run: (o = {}, frames = 1): void => {
      for (let i = 0; i < frames; i++) {
        elapsed += 1 / 60;
        advanceAtmosphereFrame(frame, state, inputs({ elapsed, ...o }));
      }
    },
  };
}

describe("advancing the atmosphere frame", () => {
  test("the first look from the world's clock replaces the connecting day outright", () => {
    const { frame, run } = setup();
    run({ time_sync: timeSync(0.75) });
    expect(frame.has_world_clock).toBeTrue();
    expect(frame.daylight).toBe(0);
    expect(frame.star_visibility).toBe(1);
    expect(frame.world_seed).toBe(worldSeed("lorahworld"));
  });

  test("fog closes in at the view distance and follows it", () => {
    const { frame, run } = setup();
    run({}, 1);
    expect(frame.fog_far).toBeLessThanOrEqual(50);
    run({ view_distance: 140 }, 600);
    expect(frame.fog_far).toBeGreaterThan(100);
  });

  test("weather changes ease rather than pop", () => {
    const { frame, run } = setup();
    run({}, 1);
    run({ time_sync: timeSync(0.25, "rain") }, 1);
    expect(frame.precipitation).toBeGreaterThan(0);
    expect(frame.precipitation).toBeLessThan(0.2);
    run({ time_sync: timeSync(0.25, "rain") }, 600);
    expect(frame.precipitation).toBeCloseTo(1, 1);
    expect(frame.cloud_cover).toBeGreaterThan(0.9);
  });

  test("rain soaks the world over some seconds and it dries out slower", () => {
    const { frame, run } = setup();
    run({ time_sync: timeSync(0.25, "rain") }, 60 * 60);
    expect(frame.wetness).toBeGreaterThan(0.9);
    run({ time_sync: timeSync(0.25, "clear") }, 60 * 20);
    const afterTwenty = frame.wetness;
    expect(afterTwenty).toBeGreaterThan(0.4);
    run({ time_sync: timeSync(0.25, "clear") }, 60 * 240);
    expect(frame.wetness).toBeLessThan(0.05);
  });

  test("open water closes the fog right in and hides the sky", () => {
    const { frame, run } = setup();
    run({}, 1);
    run({ underwater: true }, 120);
    expect(frame.fog_far).toBeCloseTo(UNDERWATER_FOG_FAR, 0);
    expect(frame.sky_occlusion).toBeCloseTo(1, 2);
    expect(frame.haze).toBeCloseTo(1, 2);
    run({ underwater: false }, 120);
    expect(frame.sky_occlusion).toBeLessThan(0.01);
  });

  test("rain turns to snow over a snowfield, slowly", () => {
    const { frame, run } = setup();
    run({ camera_ground: "SNOW" }, 1);
    expect(frame.snow).toBeLessThan(0.1);
    run({ camera_ground: "SNOW" }, 900);
    expect(frame.snow).toBeGreaterThan(0.95);
  });

  test("the dead forest's murk greys the horizon and thickens the fog", () => {
    const grass = setup();
    grass.run({}, 900);
    const dirt = setup();
    dirt.run({ camera_ground: "DIRT" }, 900);
    expect(dirt.frame.fog_far).toBeLessThan(grass.frame.fog_far);
    expect(dirt.frame.sky_horizon.b).toBeLessThan(grass.frame.sky_horizon.b);
  });

  test("a storm flashes with lightning; clear skies never do", () => {
    const { frame, run } = setup();
    let flashed = 0;
    // Five minutes of storm, a frame at a time from the clock's point of view
    for (let s = 0; s < 300 * 20; s++) {
      run({ time_sync: timeSync(0.25 + (s * 50) / DAY, "storm"), elapsed: 1 + s * 0.05 }, 1);
      flashed = Math.max(flashed, frame.lightning_flash);
    }
    expect(flashed).toBeGreaterThan(0.3);
    const calm = setup();
    for (let s = 0; s < 2000; s++) {
      calm.run({ time_sync: timeSync(0.25 + (s * 50) / DAY) }, 1);
      expect(calm.frame.lightning_flash).toBe(0);
    }
  });

  test("the moon follows the clock's cycle, full on the first midnight", () => {
    const { frame, run } = setup();
    run({ time_sync: timeSync(0.75) });
    expect(frame.moon_cycle_phase).toBeCloseTo(0.5);
    expect(frame.moon_illumination).toBeCloseTo(1);
    expect(frame.moon_direction.y).toBeGreaterThan(0.5);
    expect(frame.moon_light).toBeCloseTo(1);
  });

  test("a world swap reseeds the frame", () => {
    const { frame, run } = setup();
    run({}, 1);
    run({ world: "elsewhere" as IAtmosphereFrameInputs["world"] }, 1);
    expect(frame.world_seed).toBe(worldSeed("elsewhere"));
  });
});
