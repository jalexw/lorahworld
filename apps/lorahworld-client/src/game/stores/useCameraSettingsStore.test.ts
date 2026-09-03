import { beforeEach, describe, expect, test } from "bun:test";
import useCameraSettingsStore from "./useCameraSettingsStore";
import {
  defaultCameraSettings,
  THIRD_PERSON_DISTANCE_RANGE,
  THIRD_PERSON_HEIGHT_RANGE,
  THIRD_PERSON_SHOULDER_OFFSET_RANGE,
} from "@/lib/CameraSettings";

describe("useCameraSettingsStore", () => {
  beforeEach(() => {
    useCameraSettingsStore.getState().resetCameraSettings();
  });

  test("starts at the default third-person framing", () => {
    const { distance, height, shoulderOffset } =
      useCameraSettingsStore.getState();
    expect(distance).toBe(defaultCameraSettings.distance);
    expect(height).toBe(defaultCameraSettings.height);
    expect(shoulderOffset).toBe(defaultCameraSettings.shoulderOffset);
  });

  test("stores the distance, height and shoulder offset the player sets", () => {
    useCameraSettingsStore.getState().setDistance(12);
    useCameraSettingsStore.getState().setHeight(3.5);
    useCameraSettingsStore.getState().setShoulderOffset(0.5);
    expect(useCameraSettingsStore.getState().distance).toBe(12);
    expect(useCameraSettingsStore.getState().height).toBe(3.5);
    expect(useCameraSettingsStore.getState().shoulderOffset).toBe(0.5);
  });

  test("clamps settings to the tunable ranges", () => {
    useCameraSettingsStore.getState().setDistance(0);
    expect(useCameraSettingsStore.getState().distance).toBe(
      THIRD_PERSON_DISTANCE_RANGE.min,
    );
    useCameraSettingsStore.getState().setDistance(1000);
    expect(useCameraSettingsStore.getState().distance).toBe(
      THIRD_PERSON_DISTANCE_RANGE.max,
    );

    useCameraSettingsStore.getState().setHeight(-5);
    expect(useCameraSettingsStore.getState().height).toBe(
      THIRD_PERSON_HEIGHT_RANGE.min,
    );
    useCameraSettingsStore.getState().setHeight(1000);
    expect(useCameraSettingsStore.getState().height).toBe(
      THIRD_PERSON_HEIGHT_RANGE.max,
    );

    useCameraSettingsStore.getState().setShoulderOffset(-1000);
    expect(useCameraSettingsStore.getState().shoulderOffset).toBe(
      THIRD_PERSON_SHOULDER_OFFSET_RANGE.min,
    );
    useCameraSettingsStore.getState().setShoulderOffset(1000);
    expect(useCameraSettingsStore.getState().shoulderOffset).toBe(
      THIRD_PERSON_SHOULDER_OFFSET_RANGE.max,
    );
  });

  test("accepts a negative shoulder offset — the camera over the left shoulder", () => {
    useCameraSettingsStore.getState().setShoulderOffset(-1.25);
    expect(useCameraSettingsStore.getState().shoulderOffset).toBe(-1.25);
  });

  test("reset restores the default framing", () => {
    useCameraSettingsStore.getState().setDistance(20);
    useCameraSettingsStore.getState().setHeight(6);
    useCameraSettingsStore.getState().setShoulderOffset(1.25);
    useCameraSettingsStore.getState().resetCameraSettings();
    expect(useCameraSettingsStore.getState().distance).toBe(
      defaultCameraSettings.distance,
    );
    expect(useCameraSettingsStore.getState().height).toBe(
      defaultCameraSettings.height,
    );
    expect(useCameraSettingsStore.getState().shoulderOffset).toBe(
      defaultCameraSettings.shoulderOffset,
    );
  });
});
