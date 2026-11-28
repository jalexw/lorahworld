import { describe, expect, test } from "bun:test";
import { GAMEPAD_BUTTONS } from "./gamepad-snapshot";
import {
  GAMEPAD_BUTTON_LABELS,
  GAMEPAD_FAMILIES,
  gamepadButtonLabel,
  gamepadFamilyFromId,
} from "./gamepad-family";

describe("gamepadFamilyFromId", () => {
  test("tells Sony's pads by vendor or name, in each browser's id format", () => {
    expect(gamepadFamilyFromId("DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)")).toBe(
      "playstation",
    );
    expect(gamepadFamilyFromId("Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)")).toBe(
      "playstation",
    );
    expect(gamepadFamilyFromId("054c-0ce6-DualSense Wireless Controller")).toBe("playstation");
    expect(gamepadFamilyFromId("DUALSHOCK 4 Wireless Controller")).toBe("playstation");
  });

  test("tells Nintendo's pads", () => {
    expect(gamepadFamilyFromId("Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)")).toBe("nintendo");
    expect(gamepadFamilyFromId("Joy-Con L+R")).toBe("nintendo");
  });

  test("gives everything else, Xbox pads included, the Xbox names", () => {
    expect(gamepadFamilyFromId("Xbox 360 Controller (XInput STANDARD GAMEPAD)")).toBe("xbox");
    expect(gamepadFamilyFromId("045e-0b13-Xbox Wireless Controller")).toBe("xbox");
    expect(gamepadFamilyFromId("Some Generic USB Gamepad")).toBe("xbox");
  });
});

describe("GAMEPAD_BUTTON_LABELS", () => {
  test("every family names every button", () => {
    for (const family of GAMEPAD_FAMILIES) {
      for (const button of GAMEPAD_BUTTONS) {
        expect(GAMEPAD_BUTTON_LABELS[family][button].length).toBeGreaterThan(0);
      }
    }
  });

  test("the same position wears each family's own name", () => {
    expect(gamepadButtonLabel("xbox", "south")).toBe("A");
    expect(gamepadButtonLabel("playstation", "south")).toBe("Cross");
    expect(gamepadButtonLabel("nintendo", "south")).toBe("B");
    expect(gamepadButtonLabel("playstation", "rightTrigger")).toBe("R2");
  });
});
