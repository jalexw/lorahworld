import { describe, expect, test } from "bun:test";
import {
  ATMOSPHERE_FRAME_PRIORITY,
  CAMERA_FRAME_PRIORITY,
  CHARACTER_TRANSFORM_FRAME_PRIORITY,
  GAMEPAD_FRAME_PRIORITY,
  INPUT_FRAME_PRIORITY,
  RENDER_FRAME_PRIORITY,
} from "./frameLoopPriorities";

/** Every priority the scene's own work runs at — all but the frame's render. */
const ALL_PRIORITIES: ReadonlyArray<[label: string, priority: number]> = [
  ["gamepad", GAMEPAD_FRAME_PRIORITY],
  ["input", INPUT_FRAME_PRIORITY],
  ["character transforms", CHARACTER_TRANSFORM_FRAME_PRIORITY],
  ["atmosphere", ATMOSPHERE_FRAME_PRIORITY],
  ["camera", CAMERA_FRAME_PRIORITY],
];

interface FrameSubscriber {
  label: string;
  priority: number;
}

/**
 * Mirrors how React Three Fiber orders `useFrame` callbacks: subscribers are
 * pushed in mount order and then sorted ascending by priority, and
 * `Array.prototype.sort` is stable, so equal priorities keep mount order.
 */
function runOrder(
  mountOrder: ReadonlyArray<FrameSubscriber>,
): ReadonlyArray<string> {
  return [...mountOrder]
    .sort((a, b) => a.priority - b.priority)
    .map((subscriber) => subscriber.label);
}

describe("frame loop priorities", () => {
  test("character transforms run before the camera that follows them", () => {
    expect(CHARACTER_TRANSFORM_FRAME_PRIORITY).toBeLessThan(
      CAMERA_FRAME_PRIORITY,
    );
  });

  test("the character wins even when it mounts after the camera", () => {
    // The controlled character is gated on its spawn announcement, so it
    // mounts seconds after the camera. Without an explicit priority the
    // camera would run first and follow last frame's character position,
    // which reads on screen as the character stuttering against the world.
    const order = runOrder([
      { label: "camera", priority: CAMERA_FRAME_PRIORITY },
      {
        label: "character transforms",
        priority: CHARACTER_TRANSFORM_FRAME_PRIORITY,
      },
    ]);

    expect(order).toEqual(["character transforms", "camera"]);
  });

  test("the render that takes over from R3F runs after everything else", () => {
    // The bloom draws the scene itself and then its passes: nothing may
    // move a character or the camera after the frame has been drawn.
    expect(RENDER_FRAME_PRIORITY).toBeGreaterThan(0);
    for (const [, priority] of ALL_PRIORITIES) {
      expect(priority).toBeLessThan(RENDER_FRAME_PRIORITY);
    }
    const order = runOrder([
      { label: "render", priority: RENDER_FRAME_PRIORITY },
      { label: "camera", priority: CAMERA_FRAME_PRIORITY },
      { label: "input", priority: INPUT_FRAME_PRIORITY },
    ]);
    expect(order).toEqual(["input", "camera", "render"]);
  });

  test("no priority but the render's is positive", () => {
    // R3F stops rendering the scene automatically as soon as any subscriber
    // registers a priority above 0, expecting the app to render itself —
    // which only the render's one subscriber does.
    for (const [label, priority] of ALL_PRIORITIES) {
      expect({ label, positive: priority > 0 }).toEqual({
        label,
        positive: false,
      });
    }
  });
});
