import { describe, expect, test } from "bun:test";
import { FakeLiveParam } from "../live-audio-test-helpers";
import { isGainChangeMeaningful, isHzChangeMeaningful, steerGain, steerHz } from "./steer-param";

describe("steering a live parameter", () => {
  test("a meaningful change glides with setTargetAtTime and is held as sent", () => {
    const param = new FakeLiveParam(0);
    const sent = steerGain(param, 0, 0.3, 5, 0.4);
    expect(sent).toBe(0.3);
    expect(param.events).toEqual([{ method: "target", value: 0.3, time: 5, time_constant: 0.4 }]);
  });

  // A frame loop at 60 Hz must not flood the automation timeline
  test("a change too small to hear is not sent", () => {
    const param = new FakeLiveParam(0);
    expect(steerGain(param, 0.3, 0.301, 5, 0.4)).toBe(0.3);
    expect(steerHz(param, 1000, 1004, 5, 0.4)).toBe(1000);
    expect(param.events).toHaveLength(0);
  });

  test("silence is always sent, so a layer never hangs on faintly", () => {
    expect(isGainChangeMeaningful(0.0002, 0)).toBe(true);
    expect(isGainChangeMeaningful(0, 0)).toBe(false);
    expect(isGainChangeMeaningful(0, 0.0001)).toBe(false);
  });

  // The API throws on a non-finite value, which would break the frame loop
  test("never sends a value that is not a finite number (or a non-positive frequency)", () => {
    expect(isGainChangeMeaningful(0.2, Number.NaN)).toBe(false);
    expect(isGainChangeMeaningful(0.2, Number.POSITIVE_INFINITY)).toBe(false);
    expect(isHzChangeMeaningful(400, Number.NaN)).toBe(false);
    expect(isHzChangeMeaningful(400, 0)).toBe(false);
  });

  test("gains compare against their size, frequencies by ratio", () => {
    expect(isGainChangeMeaningful(0.5, 0.505)).toBe(false);
    expect(isGainChangeMeaningful(0.5, 0.52)).toBe(true);
    expect(isHzChangeMeaningful(20000, 19900)).toBe(false);
    expect(isHzChangeMeaningful(20000, 420)).toBe(true);
    expect(isHzChangeMeaningful(0, 300)).toBe(true);
  });
});
