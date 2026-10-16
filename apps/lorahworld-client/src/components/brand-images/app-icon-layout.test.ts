import { describe, expect, test } from "bun:test";
import {
  appIconHornTip,
  appIconUnicornBox,
  MASKABLE_SAFE_ZONE_RADIUS_SHARE,
  type AppIconPurpose,
} from "./app-icon-layout";

const PURPOSES: readonly AppIconPurpose[] = ["apple-touch", "maskable"];

describe("appIconUnicornBox", () => {
  test("anchors the unicorn to the bottom-right corner", () => {
    for (const purpose of PURPOSES) {
      for (const size of [180, 512]) {
        const { side, offset } = appIconUnicornBox(size, purpose);
        expect(side).toBeGreaterThan(size / 2);
        expect(offset + side).toBe(size);
      }
    }
  });

  test("draws the maskable unicorn smaller than the iOS one", () => {
    expect(appIconUnicornBox(512, "maskable").side).toBeLessThan(
      appIconUnicornBox(512, "apple-touch").side,
    );
  });
});

describe("appIconHornTip", () => {
  test("keeps the maskable icon's horn inside the safe zone", () => {
    const size = 512;
    const fromCentre: number = Math.SQRT2 * (size / 2 - appIconHornTip(size, "maskable"));
    expect(fromCentre).toBeLessThan(size * MASKABLE_SAFE_ZONE_RADIUS_SHARE);
  });

  test("keeps the iOS icon's horn clear of its rounded corner", () => {
    // iOS rounds an icon's corners with a radius of about 22.5% of its side.
    const size = 180;
    const radius: number = 0.225 * size;
    const cornerInset: number = radius * (1 - Math.SQRT1_2);
    expect(appIconHornTip(size, "apple-touch")).toBeGreaterThan(cornerInset);
  });
});
