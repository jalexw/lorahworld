import { describe, expect, it } from "bun:test";
import { AdaptiveResolution, type IResolutionSample } from "./adaptive-resolution";

const slow = (fps: number): IResolutionSample => ({ fps, cpu_ms: 2, disturbed: false });
const fast: IResolutionSample = { fps: 60, cpu_ms: 4, disturbed: false };

/** Feed the same window `n` times; returns the step after. */
function feed(auto: AdaptiveResolution, sample: IResolutionSample, n: number): number {
  for (let i = 0; i < n; i++) {
    auto.observe(sample);
  }
  return auto.step;
}

describe("the Auto resolution", () => {
  it("starts at the finest step and stays there while the frame rate holds", () => {
    const auto = new AdaptiveResolution(4);
    expect(feed(auto, fast, 30)).toBe(0);
  });

  it("drops a step after a few slow seconds the GPU is to blame for, and keeps it when it helps", () => {
    const auto = new AdaptiveResolution(4);
    expect(feed(auto, slow(30), 2)).toBe(0);
    expect(feed(auto, slow(30), 1)).toBe(1);
    // Settling, then the drop is judged: 30 → 40 fps helped
    expect(feed(auto, slow(40), 3)).toBe(1);
    // Still slow, so it keeps going down
    expect(feed(auto, slow(40), 3)).toBe(2);
  });

  it("undoes a drop that did not help (a capped frame rate), and waits before trying again", () => {
    const auto = new AdaptiveResolution(4, { backoff_windows: 20 });
    feed(auto, slow(30), 3);
    expect(auto.step).toBe(1);
    // A 30 fps cap: no faster at the coarser step
    expect(feed(auto, slow(30), 3)).toBe(0);
    expect(feed(auto, slow(30), 15)).toBe(0);
    // The hold is over: it tries once more, undoes it again, and now waits twice as long
    expect(feed(auto, slow(30), 5)).toBe(1);
    expect(feed(auto, slow(30), 3)).toBe(0);
    expect(feed(auto, slow(30), 30)).toBe(0);
  });

  it("leaves the pixels alone when the frame loop's CPU work fills the frame", () => {
    const auto = new AdaptiveResolution(4);
    expect(feed(auto, { fps: 30, cpu_ms: 25, disturbed: false }, 20)).toBe(0);
  });

  it("skips disturbed windows (a shader compile, a hidden tab)", () => {
    const auto = new AdaptiveResolution(4);
    expect(feed(auto, { fps: 5, cpu_ms: 1, disturbed: true }, 20)).toBe(0);
  });

  it("never goes past its coarsest step", () => {
    const auto = new AdaptiveResolution(2);
    feed(auto, slow(20), 3);
    feed(auto, slow(30), 3);
    expect(feed(auto, slow(30), 20)).toBe(1);
  });

  it("tries a finer step after a long comfortable stretch, and steps back if it turns slow", () => {
    const auto = new AdaptiveResolution(4, { backoff_windows: 20 });
    feed(auto, slow(30), 3);
    feed(auto, fast, 3);
    expect(auto.step).toBe(1);
    expect(feed(auto, fast, 9)).toBe(1);
    expect(feed(auto, fast, 1)).toBe(0);
    // Finer is too slow: back down, and no new try while the hold lasts
    expect(feed(auto, slow(35), 3)).toBe(1);
    expect(feed(auto, fast, 15)).toBe(1);
  });

  it("keeps a finer step that holds up", () => {
    const auto = new AdaptiveResolution(4);
    feed(auto, slow(30), 3);
    feed(auto, fast, 13);
    expect(auto.step).toBe(0);
    expect(feed(auto, fast, 20)).toBe(0);
  });
});
