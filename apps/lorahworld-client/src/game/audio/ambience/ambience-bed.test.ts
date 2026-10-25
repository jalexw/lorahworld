import { describe, expect, test } from "bun:test";
import { createFakeLiveOutput, FAKE_NOISE, type FakeLiveGain, type FakeLiveSource } from "../live-audio-test-helpers";
import { MUFFLE_OPEN_HZ } from "../live-audio-api";
import {
  applyAmbienceMix,
  BED_RELEASE_SECONDS,
  createAmbienceBed,
  disconnectAmbienceBed,
  releaseAmbienceBed,
} from "./ambience-bed";
import { AMBIENCE_BED_LAYER_IDS, AMBIENCE_BED_LAYERS } from "./ambience-bed-layers";
import { createAmbienceMix, MUFFLE_UNDERWATER_HZ } from "./ambience-mix";
import { AMBIENCE_PAN_POSITIONS } from "./ambience-sends";

function build() {
  const output = createFakeLiveOutput();
  const bed = createAmbienceBed(output);
  return { output, bed };
}

describe("the ambience bed", () => {
  test("builds every layer silent into the ambience bus, its sources looping from the start", () => {
    const { output, bed } = build();
    for (const id of AMBIENCE_BED_LAYER_IDS) {
      const layer = bed.layers[id];
      const gain = layer.gain as FakeLiveGain;
      expect(gain.gain.value).toBe(0);
      expect(gain.connected_to).toEqual([output.ambience]);
      expect(layer.sources).toHaveLength(AMBIENCE_BED_LAYERS[id].sources.length);
      for (const source of layer.sources as FakeLiveSource[]) {
        expect(source.started_at).toBe(output.context.currentTime);
        expect(source.stopped_at).toBeNull();
      }
    }
    const noise = output.context.all<FakeLiveSource>("buffer");
    expect(noise.length).toBeGreaterThan(0);
    for (const source of noise) {
      expect(source.loop).toBe(true);
      expect(Object.values(FAKE_NOISE)).toContain(source.buffer as (typeof FAKE_NOISE)["white"]);
    }
  });

  // Layers sharing a noise colour start at different points in the loop,
  // so they never move in step
  test("starts each noise source at its own point in the loop", () => {
    const { output } = build();
    const offsets = output.context.all<FakeLiveSource>("buffer").map((source) => source.start_offset);
    expect(new Set(offsets).size).toBe(offsets.length);
  });

  test("builds the calls' stereo positions and the cave echo", () => {
    const { bed } = build();
    expect(bed.sends.pans.map((pan) => (pan as unknown as { pan: { events: { value: number }[] } }).pan.events[0]!.value)).toEqual([
      ...AMBIENCE_PAN_POSITIONS,
    ]);
  });

  test("glides each layer and the low-pass to the mix, then sends nothing while it holds", () => {
    const { output, bed } = build();
    const mix = createAmbienceMix();
    mix.wind_gain = 0.2;
    mix.wind_hz = 600;
    mix.rain_gain = 0.3;
    mix.muffle_hz = MUFFLE_UNDERWATER_HZ;
    applyAmbienceMix(bed, mix, 11);
    const wind = bed.layers.wind;
    expect((wind.gain as FakeLiveGain).gain.targets()).toEqual([0.2]);
    expect(wind.steered).not.toBeNull();
    expect((wind.steered as unknown as { frequency: { targets(): number[] } }).frequency.targets()).toEqual([600]);
    expect(output.muffle.frequency.targets()).toEqual([MUFFLE_UNDERWATER_HZ]);

    const before: number = output.context.nodes.reduce(
      (count, node) => count + ((node as Partial<FakeLiveGain>).gain?.events.length ?? 0),
      0,
    );
    applyAmbienceMix(bed, mix, 12);
    const after: number = output.context.nodes.reduce(
      (count, node) => count + ((node as Partial<FakeLiveGain>).gain?.events.length ?? 0),
      0,
    );
    expect(after).toBe(before);
    expect(output.muffle.frequency.targets()).toHaveLength(1);
  });

  test("letting it go fades every layer out, stops its sources once silent and opens the low-pass", () => {
    const { output, bed } = build();
    const mix = createAmbienceMix();
    mix.muffle_hz = MUFFLE_UNDERWATER_HZ;
    applyAmbienceMix(bed, mix, 11);
    releaseAmbienceBed(bed, 20);
    for (const id of AMBIENCE_BED_LAYER_IDS) {
      expect((bed.layers[id].gain as FakeLiveGain).gain.targets().at(-1)).toBe(0);
      for (const source of bed.layers[id].sources as FakeLiveSource[]) {
        expect(source.stopped_at).toBe(20 + BED_RELEASE_SECONDS);
      }
    }
    expect(output.muffle.frequency.targets().at(-1)).toBe(MUFFLE_OPEN_HZ);
    // A released bed ignores further mixes
    mix.wind_gain = 0.5;
    applyAmbienceMix(bed, mix, 21);
    expect((bed.layers.wind.gain as FakeLiveGain).gain.targets()).not.toContain(0.5);
  });

  test("disconnects every node it built", () => {
    const { output, bed } = build();
    releaseAmbienceBed(bed, 20);
    disconnectAmbienceBed(bed);
    for (const node of output.context.nodes) {
      expect(node.disconnected).toBe(true);
    }
    expect(output.ambience.disconnected).toBe(false);
  });
});
