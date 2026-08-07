import { describe, expect, test } from "bun:test";
import {
  CAMERA_FRAME_PRIORITY,
  CHARACTER_TRANSFORM_FRAME_PRIORITY,
} from "./frameLoopPriorities";

const ALL_PRIORITIES: ReadonlyArray<[label: string, priority: number]> = [
  ["character transforms", CHARACTER_TRANSFORM_FRAME_PRIORITY],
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

  test("no priority is positive", () => {
    // R3F stops rendering the scene automatically as soon as any subscriber
    // registers a priority above 0, expecting the app to render itself.
    for (const [label, priority] of ALL_PRIORITIES) {
      expect({ label, positive: priority > 0 }).toEqual({
        label,
        positive: false,
      });
    }
  });
});
