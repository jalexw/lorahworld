import { describe, expect, test } from "bun:test";
import { detectDesktopPlatform } from "./detect-desktop-platform";

describe("detectDesktopPlatform", () => {
  test("the three desktops", () => {
    expect(
      detectDesktopPlatform({
        userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36",
      }),
    ).toBe("windows");
    expect(
      detectDesktopPlatform({
        userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Safari/605.1.15",
      }),
    ).toBe("macos");
    // A Steam Deck's desktop mode
    expect(
      detectDesktopPlatform({
        userAgent: "Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0",
      }),
    ).toBe("linux");
  });

  test("a browser's own platform hint", () => {
    expect(detectDesktopPlatform({ userAgent: "Mozilla/5.0", platform: "Windows" })).toBe("windows");
    expect(detectDesktopPlatform({ userAgent: "Mozilla/5.0", platform: "macOS" })).toBe("macos");
  });

  test("phones, tablets, Chromebooks and consoles have none", () => {
    for (const userAgent of [
      "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Mobile Safari/537.36",
      "Mozilla/5.0 (X11; CrOS x86_64 16000.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36",
      "Mozilla/5.0 (PlayStation; PlayStation 5/9.00) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
      "",
    ]) {
      expect(detectDesktopPlatform({ userAgent })).toBeNull();
    }
    // An iPad asking for the desktop site
    expect(
      detectDesktopPlatform({
        userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Safari/605.1.15",
        maxTouchPoints: 5,
      }),
    ).toBeNull();
  });
});
