import { describe, expect, test } from "bun:test";
import { isDesktopAppUserAgent } from "./desktop-app";

describe("isDesktopAppUserAgent", () => {
  test("the desktop app's window names Electron", () => {
    expect(
      isDesktopAppUserAgent(
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Lorahworld/0.0.1 Chrome/156.0.8078.109 Electron/45.5.0 Safari/537.36",
      ),
    ).toBe(true);
  });

  test("a browser does not", () => {
    for (const userAgent of [
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.0 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (PlayStation; PlayStation 5/9.00) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
      "NotElectron/1.0 MyElectronics/2",
      "",
      undefined,
    ]) {
      expect(isDesktopAppUserAgent(userAgent)).toBe(false);
    }
  });
});
