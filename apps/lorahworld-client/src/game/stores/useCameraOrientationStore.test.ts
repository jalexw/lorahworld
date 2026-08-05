import { beforeEach, describe, expect, test } from "bun:test";
import useCameraOrientationStore from "./useCameraOrientationStore";
import {
  CAMERA_PITCH_LIMITS,
  MOUSE_LOOK_SENSITIVITY,
  defaultCameraSettings,
} from "@/lib/CameraSettings";
import { Degrees } from "@/lib/AngleMeasurements";

describe("useCameraOrientationStore", () => {
  beforeEach(() => {
    useCameraOrientationStore.getState().reset();
  });

  test("starts facing north, with first person level and third person at the legacy elevation", () => {
    const { yaw, pitchByMode } = useCameraOrientationStore.getState();
    expect(yaw).toBeCloseTo(Math.PI);
    expect(pitchByMode.first_person).toBeCloseTo(0); // at the horizon
    expect(pitchByMode.third_person).toBeCloseTo(
      -new Degrees(defaultCameraSettings.yAngle).radians,
    );
  });

  test("moving the mouse right turns right; moving it up looks up", () => {
    const before = useCameraOrientationStore.getState();
    useCameraOrientationStore
      .getState()
      .applyMouseLookDelta(100, -50, "first_person");
    const after = useCameraOrientationStore.getState();

    // Turning right from north (PI) heads toward east (PI/2): yaw decreases
    expect(after.yaw).toBeCloseTo(before.yaw - 100 * MOUSE_LOOK_SENSITIVITY);
    expect(after.pitchByMode.first_person).toBeCloseTo(
      before.pitchByMode.first_person + 50 * MOUSE_LOOK_SENSITIVITY,
    );
  });

  test("only the active view mode's pitch changes", () => {
    const before = useCameraOrientationStore.getState();
    useCameraOrientationStore
      .getState()
      .applyMouseLookDelta(0, -200, "first_person");
    const after = useCameraOrientationStore.getState();

    expect(after.pitchByMode.first_person).not.toBeCloseTo(
      before.pitchByMode.first_person,
    );
    expect(after.pitchByMode.third_person).toBeCloseTo(
      before.pitchByMode.third_person,
    );
  });

  test("wraps the yaw instead of growing without bound", () => {
    for (let i = 0; i < 100; i++) {
      useCameraOrientationStore
        .getState()
        .applyMouseLookDelta(500, 0, "first_person");
    }
    const { yaw } = useCameraOrientationStore.getState();
    expect(yaw).toBeGreaterThan(-Math.PI - 1e-9);
    expect(yaw).toBeLessThanOrEqual(Math.PI + 1e-9);
  });

  test("clamps the pitch to the active view mode's limits", () => {
    // Drag far down in first person: stops at the first-person floor
    useCameraOrientationStore
      .getState()
      .applyMouseLookDelta(0, 100_000, "first_person");
    expect(
      useCameraOrientationStore.getState().pitchByMode.first_person,
    ).toBeCloseTo(CAMERA_PITCH_LIMITS.first_person.minRadians);

    // Drag far up in third person: stops below the third-person ceiling
    useCameraOrientationStore
      .getState()
      .applyMouseLookDelta(0, -100_000, "third_person");
    expect(
      useCameraOrientationStore.getState().pitchByMode.third_person,
    ).toBeCloseTo(CAMERA_PITCH_LIMITS.third_person.maxRadians);
  });
});
