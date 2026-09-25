// perf-overlay-format.ts
//
// Text for the performance overlay: milliseconds, a dropped frame's
// one-line blame, a browser long task's scripts. Pure.

import type {
  ILongFrameRecord,
  ILongTaskAttribution,
} from "@/game/perf/long-frame-log";
import type { ISpanStat } from "@/game/perf/span-stat-table";

/** "4.2", "38", or "–" for an unmeasured value. */
export function formatMs(ms: number | null | undefined): string {
  if (typeof ms !== "number" || !Number.isFinite(ms)) {
    return "–";
  }
  return ms < 10 ? ms.toFixed(1) : ms.toFixed(0);
}

/** "12.3k" style counts. */
export function formatCount(n: number | null | undefined): string {
  if (typeof n !== "number" || !Number.isFinite(n)) {
    return "–";
  }
  if (Math.abs(n) >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(1)}M`;
  }
  if (Math.abs(n) >= 10_000) {
    return `${(n / 1000).toFixed(1)}k`;
  }
  return Math.round(n).toString();
}

/** "label 12.0 ms ×3" */
export function formatSpanStat(stat: ISpanStat): string {
  const times = stat.count > 1 ? ` ×${stat.count}` : "";
  return `${stat.label} ${formatMs(stat.ms)} ms${times}`;
}

/**
 * The parts of a dropped frame worth a glance, heaviest first: the frame's
 * own R3F work, top-level-ish spans, unattributed time, shader compiles.
 */
export function describeLongFrame(record: ILongFrameRecord, span_limit: number = 4): string[] {
  const parts: string[] = [];
  const work = record.work;
  if (work) {
    parts.push(`frame ${formatMs(work.frame_callbacks_ms)} + render ${formatMs(work.render_ms)}`);
    if (work.programs_compiled > 0) {
      parts.push(`${work.programs_compiled} shader${work.programs_compiled === 1 ? "" : "s"} compiled`);
    }
  }
  if (record.gpu_ms !== null) {
    parts.push(`GPU ${formatMs(record.gpu_ms)}`);
  }
  for (const span of record.spans.slice(0, span_limit)) {
    parts.push(formatSpanStat(span));
  }
  if (record.unattributed_ms >= 1) {
    parts.push(`unattributed ${formatMs(record.unattributed_ms)}`);
  }
  return parts;
}

/** "LoAF 92 ms: FrameRequestCallback 70 · WebSocket.onmessage 15" */
export function describeLongTask(task: ILongTaskAttribution, script_limit: number = 2): string {
  const kind = task.kind === "long-animation-frame" ? "LoAF" : "long task";
  const scripts = task.scripts
    .slice(0, script_limit)
    .map((script) => {
      const who = script.invoker || script.invoker_type || "script";
      const layout =
        script.forced_style_and_layout_ms >= 1
          ? ` (+${formatMs(script.forced_style_and_layout_ms)} layout)`
          : "";
      return `${who} ${formatMs(script.duration_ms)}${layout}`;
    })
    .join(" · ");
  return `${kind} ${formatMs(task.duration_ms)} ms${scripts ? `: ${scripts}` : ""}`;
}

/** Seconds ago, from performance-timeline times. */
export function formatAgo(then_ms: number, now_ms: number): string {
  const seconds = Math.max(0, (now_ms - then_ms) / 1000);
  return seconds < 60 ? `${seconds.toFixed(0)}s ago` : `${(seconds / 60).toFixed(0)}m ago`;
}
