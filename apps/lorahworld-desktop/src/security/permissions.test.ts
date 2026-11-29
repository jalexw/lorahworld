import { describe, expect, test } from "bun:test";
import { isPermissionAllowed } from "./permissions";

describe("isPermissionAllowed", () => {
  test("the game gets the mouse and the screen", () => {
    expect(isPermissionAllowed("pointerLock")).toBe(true);
    expect(isPermissionAllowed("fullscreen")).toBe(true);
  });

  test("nothing reaches the player's devices or whereabouts", () => {
    for (const permission of [
      "media",
      "geolocation",
      "notifications",
      "midi",
      "hid",
      "serial",
      "usb",
      "openExternal",
      "clipboard-read",
      "display-capture",
      "unknown",
    ]) {
      expect({ permission, allowed: isPermissionAllowed(permission) }).toEqual({
        permission,
        allowed: false,
      });
    }
  });
});
