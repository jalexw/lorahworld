import { describe, expect, it } from "bun:test";
import {
  isWorldViewDrawn,
  WORLD_VIEW_MAX_FRAME_MS,
  WORLD_VIEW_SETTLE_FRAMES,
  WORLD_VIEW_TIMEOUT_MS,
  WorldViewReadiness,
  type IWorldViewProgress,
} from "./world-view-readiness";

const DRAWN: IWorldViewProgress = { regions_built: 9, regions_waiting: 0, shaders_warmed: true };
const FRAME_MS = 16;

/** Feed `frames` frames of `progress`; true if any of them let the view be shown. */
function feed(readiness: WorldViewReadiness, progress: IWorldViewProgress, frames: number): boolean {
  let shown = false;
  for (let i = 0; i < frames; i++) {
    shown = readiness.frame(progress, FRAME_MS) || shown;
  }
  return shown;
}

describe("world view readiness", () => {
  it("is drawn once its terrain is merged and the shaders are warmed", () => {
    expect(isWorldViewDrawn(DRAWN)).toBeTrue();
    expect(isWorldViewDrawn({ ...DRAWN, regions_waiting: 2 })).toBeFalse();
    expect(isWorldViewDrawn({ ...DRAWN, shaders_warmed: false })).toBeFalse();
  });

  it("is not drawn before any region has been merged", () => {
    // The regions ask to be merged a moment after the view mounts: an empty
    // queue before then is nothing merged yet, not everything
    expect(isWorldViewDrawn({ ...DRAWN, regions_built: 0 })).toBeFalse();
  });

  it("shows the view once it has stayed drawn for the settle frames", () => {
    const readiness = new WorldViewReadiness();
    expect(feed(readiness, { ...DRAWN, regions_waiting: 4 }, 10)).toBeFalse();
    expect(feed(readiness, DRAWN, WORLD_VIEW_SETTLE_FRAMES - 1)).toBeFalse();
    expect(readiness.frame(DRAWN, FRAME_MS)).toBeTrue();
  });

  it("starts the settle count again when new regions arrive", () => {
    const readiness = new WorldViewReadiness();
    expect(feed(readiness, DRAWN, WORLD_VIEW_SETTLE_FRAMES - 1)).toBeFalse();
    expect(readiness.frame({ ...DRAWN, regions_waiting: 1 }, FRAME_MS)).toBeFalse();
    expect(feed(readiness, DRAWN, WORLD_VIEW_SETTLE_FRAMES - 1)).toBeFalse();
    expect(readiness.frame(DRAWN, FRAME_MS)).toBeTrue();
  });

  it("shows the view anyway once it has rendered long enough", () => {
    const readiness = new WorldViewReadiness();
    const stuck: IWorldViewProgress = { ...DRAWN, shaders_warmed: false };
    const frames: number = Math.ceil(WORLD_VIEW_TIMEOUT_MS / FRAME_MS);
    expect(feed(readiness, stuck, frames - 1)).toBeFalse();
    expect(readiness.frame(stuck, FRAME_MS)).toBeTrue();
  });

  it("counts a long gap between frames as one long frame at most", () => {
    // A tab left in the background while loading draws nothing; its first
    // frame back must not use the whole wait up
    const readiness = new WorldViewReadiness();
    const stuck: IWorldViewProgress = { ...DRAWN, regions_built: 0 };
    expect(readiness.frame(stuck, 60_000)).toBeFalse();
    const frames: number = Math.ceil((WORLD_VIEW_TIMEOUT_MS - WORLD_VIEW_MAX_FRAME_MS) / FRAME_MS);
    expect(feed(readiness, stuck, frames - 1)).toBeFalse();
    expect(readiness.frame(stuck, FRAME_MS)).toBeTrue();
  });
});
