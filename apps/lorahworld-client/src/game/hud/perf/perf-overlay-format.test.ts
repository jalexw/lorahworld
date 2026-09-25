import { describe, expect, it } from "bun:test";
import type { ILongFrameRecord } from "@/game/perf/long-frame-log";
import {
  describeLongFrame,
  describeLongTask,
  formatAgo,
  formatCount,
  formatMs,
  formatSpanStat,
} from "./perf-overlay-format";

describe("perf overlay formatting", () => {
  it("formats milliseconds and counts compactly", () => {
    expect(formatMs(4.25)).toBe("4.3");
    expect(formatMs(38.4)).toBe("38");
    expect(formatMs(NaN)).toBe("–");
    expect(formatMs(null)).toBe("–");
    expect(formatCount(950)).toBe("950");
    expect(formatCount(12_345)).toBe("12.3k");
    expect(formatCount(2_500_000)).toBe("2.5M");
    expect(formatSpanStat({ label: "blocks.group", ms: 12, count: 3, max_ms: 5 })).toBe(
      "blocks.group 12 ms ×3",
    );
    expect(formatAgo(1000, 4000)).toBe("3s ago");
  });

  it("blames a dropped frame's heaviest work", () => {
    const record: ILongFrameRecord = {
      frame: 9,
      start_ms: 0,
      interval_ms: 90,
      threshold_ms: 28,
      work: {
        frame_callbacks_ms: 1,
        render_ms: 60,
        draw_calls: 200,
        triangles: 1000,
        programs_compiled: 3,
        geometries: 10,
        textures: 2,
      },
      gpu_ms: null,
      spans: [{ label: "socket.terrainLoaded.commit", ms: 20, count: 1, max_ms: 20 }],
      unattributed_ms: 9,
      events: [],
      long_tasks: [],
    };
    expect(describeLongFrame(record)).toEqual([
      "frame 1.0 + render 60",
      "3 shaders compiled",
      "socket.terrainLoaded.commit 20 ms",
      "unattributed 9.0",
    ]);
  });

  it("names the scripts behind a browser long task", () => {
    expect(
      describeLongTask({
        kind: "long-animation-frame",
        start_ms: 0,
        duration_ms: 92,
        blocking_ms: 42,
        render_start_offset_ms: 80,
        scripts: [
          { invoker_type: "user-callback", invoker: "FrameRequestCallback", source: "", duration_ms: 70, forced_style_and_layout_ms: 0 },
          { invoker_type: "event-listener", invoker: "DOMWebSocket.onmessage", source: "", duration_ms: 15, forced_style_and_layout_ms: 2 },
        ],
      }),
    ).toBe("LoAF 92 ms: FrameRequestCallback 70 · DOMWebSocket.onmessage 15 (+2.0 layout)");
  });
});
