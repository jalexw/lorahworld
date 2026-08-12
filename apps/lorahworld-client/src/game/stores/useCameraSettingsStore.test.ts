import { beforeEach, describe, expect, test } from "bun:test";
import useCameraSettingsStore from "./useCameraSettingsStore";
import {
  defaultCameraSettings,
  THIRD_PERSON_DISTANCE_RANGE,
  THIRD_PERSON_HEIGHT_RANGE,
} from "@/lib/CameraSettings";

describe("useCameraSettingsStore", () => {
  beforeEach(() => {
    useCameraSettingsStore.getState().resetCameraSettings();
  });

  test("starts at the default third-person framing", () => {
    const { distance, height } = useCameraSettingsStore.getState();
    expect(distance).toBe(defaultCameraSettings.distance);
    expect(height).toBe(defaultCameraSettings.height);
  });

  test("stores the distance and height the player sets", () => {
    useCameraSettingsStore.getState().setDistance(12);
    useCameraSettingsStore.getState().setHeight(3.5);
    expect(useCameraSettingsStore.getState().distance).toBe(12);
    expect(useCameraSettingsStore.getState().height).toBe(3.5);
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
  });

  test("reset restores the default framing", () => {
    useCameraSettingsStore.getState().setDistance(20);
    useCameraSettingsStore.getState().setHeight(6);
    useCameraSettingsStore.getState().resetCameraSettings();
    expect(useCameraSettingsStore.getState().distance).toBe(
      defaultCameraSettings.distance,
    );
    expect(useCameraSettingsStore.getState().height).toBe(
      defaultCameraSettings.height,
    );
  });
});
