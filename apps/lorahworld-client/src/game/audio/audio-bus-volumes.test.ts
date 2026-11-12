import { describe, expect, test } from "bun:test";
import { applyAudioBusGains, MASTER_HEADROOM, VOLUME_GLIDE_SECONDS } from "./audio-bus-volumes";
import { FakeLiveParam } from "./live-audio-test-helpers";

function params() {
  return {
    master: new FakeLiveParam(1),
    ambience: new FakeLiveParam(1),
    effects: new FakeLiveParam(1),
    music: new FakeLiveParam(1),
  };
}

describe("applyAudioBusGains", () => {
  test("building the graph sets every bus at once, the master under its headroom", () => {
    const buses = params();
    applyAudioBusGains(buses, { master: 1, ambience: 0.64, effects: 1, music: 0.49 }, 3, true);
    expect(buses.master.value).toBe(MASTER_HEADROOM);
    expect(buses.ambience.value).toBe(0.64);
    expect(buses.effects.value).toBe(1);
    expect(buses.music.value).toBe(0.49);
    expect(buses.master.events).toEqual([{ method: "set", value: MASTER_HEADROOM, time: 3 }]);
  });

  // A slider dragged is heard gliding, not stepping (no zipper noise)
  test("a settings change glides each bus to its new gain", () => {
    const buses = params();
    applyAudioBusGains(buses, { master: 0, ambience: 0.25, effects: 0.5, music: 0.36 }, 7);
    expect(buses.master.events).toEqual([{ method: "target", value: 0, time: 7, time_constant: VOLUME_GLIDE_SECONDS }]);
    expect(buses.ambience.targets()).toEqual([0.25]);
    expect(buses.effects.targets()).toEqual([0.5]);
    expect(buses.music.targets()).toEqual([0.36]);
  });
});
