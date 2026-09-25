// long-task-observer.ts
//
// The browser's own blame for long main-thread work: Long Animation Frame
// entries (Chromium 123+), which name the scripts that ran — invoker
// ("FrameRequestCallback", "WebSocket.onmessage", "MessagePort.onmessage"
// for React's scheduler...), function and source position — and the older
// Long Tasks API elsewhere. This catches the work nothing in the game
// measures itself (GC shows up as a long frame whose scripts do not add up).

import type { ILongTaskAttribution, ILongTaskScript } from "./long-frame-log";

/** Scripts kept per entry, heaviest first. */
const MAX_SCRIPTS_PER_ENTRY = 5 as const satisfies number;

/** The fields of a PerformanceScriptTiming this module reads. */
export interface IScriptTimingLike {
  invokerType?: string;
  invoker?: string;
  sourceURL?: string;
  sourceFunctionName?: string;
  sourceCharPosition?: number;
  duration: number;
  forcedStyleAndLayoutDuration?: number;
}

/** The fields of a long-animation-frame / longtask entry this module reads. */
export interface ILongTaskEntryLike {
  entryType: string;
  startTime: number;
  duration: number;
  blockingDuration?: number;
  renderStart?: number;
  scripts?: readonly IScriptTimingLike[];
}

/** Shorten a script URL to its path's last segments (bundle chunk names are what matter). */
export function shortenSourceUrl(url: string | undefined): string {
  if (!url) {
    return "";
  }
  const withoutQuery = url.split(/[?#]/)[0] ?? url;
  const parts = withoutQuery.split("/").filter((part) => part.length > 0);
  return parts.slice(-2).join("/");
}

export function toLongTaskScript(script: IScriptTimingLike): ILongTaskScript {
  const fn = script.sourceFunctionName ? `${script.sourceFunctionName} ` : "";
  const at = shortenSourceUrl(script.sourceURL);
  const position =
    typeof script.sourceCharPosition === "number" && script.sourceCharPosition >= 0
      ? `:${script.sourceCharPosition}`
      : "";
  return {
    invoker_type: script.invokerType ?? "",
    invoker: script.invoker ?? "",
    source: `${fn}${at}${position}`.trim(),
    duration_ms: script.duration,
    forced_style_and_layout_ms: script.forcedStyleAndLayoutDuration ?? 0,
  };
}

export function toLongTaskAttribution(entry: ILongTaskEntryLike): ILongTaskAttribution {
  const loaf = entry.entryType === "long-animation-frame";
  const scripts = [...(entry.scripts ?? [])]
    .sort((a, b) => b.duration - a.duration)
    .slice(0, MAX_SCRIPTS_PER_ENTRY)
    .map(toLongTaskScript);
  return {
    kind: loaf ? "long-animation-frame" : "longtask",
    start_ms: entry.startTime,
    duration_ms: entry.duration,
    blocking_ms: loaf ? (entry.blockingDuration ?? null) : null,
    render_start_offset_ms:
      loaf && typeof entry.renderStart === "number" && entry.renderStart > 0
        ? entry.renderStart - entry.startTime
        : null,
    scripts,
  };
}

/**
 * Observe long animation frames (or long tasks where LoAF is unsupported)
 * and hand each one over. Returns a disconnect function; a no-op where
 * PerformanceObserver or both entry types are unavailable.
 */
export function observeLongTasks(onTask: (task: ILongTaskAttribution) => void): () => void {
  if (typeof PerformanceObserver === "undefined") {
    return (): void => {};
  }
  const supported: readonly string[] = PerformanceObserver.supportedEntryTypes ?? [];
  const type = supported.includes("long-animation-frame")
    ? "long-animation-frame"
    : supported.includes("longtask")
      ? "longtask"
      : null;
  if (!type) {
    return (): void => {};
  }
  const observer = new PerformanceObserver((list): void => {
    for (const entry of list.getEntries()) {
      onTask(toLongTaskAttribution(entry as unknown as ILongTaskEntryLike));
    }
  });
  try {
    observer.observe({ type, buffered: false });
  } catch {
    return (): void => {};
  }
  return (): void => observer.disconnect();
}
