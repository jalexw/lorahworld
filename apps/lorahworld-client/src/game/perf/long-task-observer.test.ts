import { describe, expect, it } from "bun:test";
import { shortenSourceUrl, toLongTaskAttribution } from "./long-task-observer";

describe("shortenSourceUrl", () => {
  it("keeps the last two path segments without query or hash", () => {
    expect(shortenSourceUrl("http://localhost:4268/_next/static/chunks/app-page.js?v=1#x")).toBe(
      "chunks/app-page.js",
    );
    expect(shortenSourceUrl(undefined)).toBe("");
  });
});

describe("toLongTaskAttribution", () => {
  it("summarizes a long animation frame's heaviest scripts first", () => {
    const attribution = toLongTaskAttribution({
      entryType: "long-animation-frame",
      startTime: 1000,
      duration: 120,
      blockingDuration: 70,
      renderStart: 1100,
      scripts: [
        { invokerType: "event-listener", invoker: "DOMWebSocket.onmessage", duration: 20, sourceURL: "http://x/a/b/socket.js", sourceFunctionName: "onmessage", sourceCharPosition: 42 },
        { invokerType: "user-callback", invoker: "FrameRequestCallback", duration: 80, forcedStyleAndLayoutDuration: 3 },
      ],
    });
    expect(attribution.kind).toBe("long-animation-frame");
    expect(attribution.blocking_ms).toBe(70);
    expect(attribution.render_start_offset_ms).toBe(100);
    expect(attribution.scripts.map((s) => s.invoker)).toEqual([
      "FrameRequestCallback",
      "DOMWebSocket.onmessage",
    ]);
    expect(attribution.scripts[1]!.source).toBe("onmessage b/socket.js:42");
    expect(attribution.scripts[0]!.forced_style_and_layout_ms).toBe(3);
  });

  it("reads a plain long task without LoAF fields", () => {
    const attribution = toLongTaskAttribution({ entryType: "longtask", startTime: 5, duration: 60 });
    expect(attribution).toEqual({
      kind: "longtask",
      start_ms: 5,
      duration_ms: 60,
      blocking_ms: null,
      render_start_offset_ms: null,
      scripts: [],
    });
  });
});
