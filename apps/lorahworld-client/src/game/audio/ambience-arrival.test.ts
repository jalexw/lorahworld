import { describe, expect, test } from "bun:test";
import { AMBIENCE_ARRIVAL_SWELL_SECONDS, holdAmbience, swellAmbience } from "./ambience-arrival";
import { FakeLiveParam } from "./live-audio-test-helpers";

describe("the ambience on arrival", () => {
  test("is held silent under the loading screen", () => {
    const gain = new FakeLiveParam(1);
    holdAmbience(gain, 4);
    expect(gain.value).toBe(0);
    expect(gain.events).toEqual([{ method: "set", value: 0, time: 4 }]);
  });

  test("swells to full as the view opens, on the audio clock", () => {
    const gain = new FakeLiveParam(0);
    swellAmbience(gain, 9);
    expect(gain.events).toEqual([
      { method: "target", value: 1, time: 9, time_constant: AMBIENCE_ARRIVAL_SWELL_SECONDS / 3 },
    ]);
  });
});
