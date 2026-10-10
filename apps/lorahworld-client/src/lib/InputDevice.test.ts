import { describe, expect, test } from "bun:test";
import {
  DEFAULT_TOUCH_CONTROLS_PREFERENCE,
  TOUCH_CONTROLS_PREFERENCE_LABELS,
  resolveTouchControlsEnabled,
  touchControlsPreferenceSchema,
} from "./InputDevice";

describe("resolveTouchControlsEnabled", () => {
  test("automatic follows the device's primary pointer", () => {
    expect(resolveTouchControlsEnabled("auto", true)).toBe(true);
    expect(resolveTouchControlsEnabled("auto", false)).toBe(false);
  });

  test("on and off override the device", () => {
    expect(resolveTouchControlsEnabled("on", false)).toBe(true);
    expect(resolveTouchControlsEnabled("off", true)).toBe(false);
  });

  test("the default preference is automatic, and every preference has a label", () => {
    expect(DEFAULT_TOUCH_CONTROLS_PREFERENCE).toBe("auto");
    for (const preference of touchControlsPreferenceSchema.options) {
      expect(TOUCH_CONTROLS_PREFERENCE_LABELS[preference].length).toBeGreaterThan(0);
    }
  });

  test("a stored preference that is not one of the options fails to parse", () => {
    expect(touchControlsPreferenceSchema.safeParse("sometimes").success).toBe(false);
    expect(touchControlsPreferenceSchema.safeParse("on").success).toBe(true);
  });
});
