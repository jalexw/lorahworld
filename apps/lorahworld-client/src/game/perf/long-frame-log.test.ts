import { describe, expect, it } from "bun:test";
import {
  doTimeRangesOverlap,
  LongFrameLog,
  type ILongFrameRecord,
  type ILongTaskAttribution,
} from "./long-frame-log";

function record(frame: number, start_ms: number, interval_ms: number): ILongFrameRecord {
  return {
    frame,
    start_ms,
    interval_ms,
    threshold_ms: 28,
    work: null,
    gpu_ms: null,
    spans: [],
    unattributed_ms: interval_ms,
    events: [],
    long_tasks: [],
  };
}

function task(start_ms: number, duration_ms: number): ILongTaskAttribution {
  return {
    kind: "longtask",
    start_ms,
    duration_ms,
    blocking_ms: null,
    render_start_offset_ms: null,
    scripts: [],
  };
}

describe("doTimeRangesOverlap", () => {
  it("treats touching ranges as apart", () => {
    expect(doTimeRangesOverlap(0, 10, 5, 10)).toBeTrue();
    expect(doTimeRangesOverlap(0, 10, 10, 5)).toBeFalse();
    expect(doTimeRangesOverlap(20, 5, 0, 10)).toBeFalse();
  });
});

describe("LongFrameLog", () => {
  it("keeps the newest records, newest first", () => {
    const log = new LongFrameLog(2);
    log.push(record(1, 0, 50));
    log.push(record(2, 100, 50));
    log.push(record(3, 200, 50));
    expect(log.recent().map((r) => r.frame)).toEqual([3, 2]);
  });

  it("matches long tasks to frames by time, whichever arrives first", () => {
    const log = new LongFrameLog();
    const early = task(105, 30);
    log.attachLongTask(early);
    log.push(record(2, 100, 60));
    const late = task(5, 20);
    log.push(record(1, 0, 40));
    log.attachLongTask(late);
    const [second, first] = log.recent();
    expect(first!.long_tasks).toEqual([early]);
    expect(second!.long_tasks).toEqual([late]);
    expect(log.recentLongTasks()).toEqual([late, early]);
  });

  it("sets a GPU time on the matching frame", () => {
    const log = new LongFrameLog();
    log.push(record(7, 0, 50));
    log.setGpuMs(7, 3.5);
    log.setGpuMs(8, 9);
    expect(log.recent()[0]!.gpu_ms).toBe(3.5);
  });
});
