import { describe, expect, it } from "bun:test";
import { FrameRing, type IFrameRingSample } from "./frame-ring";

function sample(frame: number, interval_ms: number): IFrameRingSample {
  return {
    frame,
    start_ms: frame * 16,
    interval_ms,
    frame_callbacks_ms: 1,
    render_ms: 2,
    gpu_ms: NaN,
    draw_calls: 10,
    triangles: 100,
  };
}

describe("FrameRing", () => {
  it("keeps the newest frames, oldest first, once it wraps", () => {
    const ring = new FrameRing(3);
    for (let f = 1; f <= 5; f++) {
      ring.push(sample(f, f * 10));
    }
    expect(ring.length).toBe(3);
    expect([...ring.recentIntervals()]).toEqual([30, 40, 50]);
    expect([...ring.recentIntervals(2)]).toEqual([40, 50]);
    expect(ring.recentSamples().map((s) => s.frame)).toEqual([3, 4, 5]);
  });

  it("fills in a GPU time that arrives late, while the frame is still held", () => {
    const ring = new FrameRing(3);
    for (let f = 1; f <= 4; f++) {
      ring.push(sample(f, 16));
    }
    expect(ring.setGpuMs(3, 7.5)).toBeTrue();
    expect(ring.recentSamples().find((s) => s.frame === 3)!.gpu_ms).toBe(7.5);
    // Frame 1 has rotated out.
    expect(ring.setGpuMs(1, 2)).toBeFalse();
  });

  it("empties on clear", () => {
    const ring = new FrameRing(2);
    ring.push(sample(1, 16));
    ring.clear();
    expect(ring.length).toBe(0);
    expect(ring.recentIntervals().length).toBe(0);
  });
});
