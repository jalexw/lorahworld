import { describe, expect, test } from "bun:test";
import { parseDesktopOptions } from "./desktop-options";

describe("parseDesktopOptions", () => {
  test("nothing asked: the packaged export, as last left", () => {
    expect(parseDesktopOptions({ argv: ["lorahworld"], env: {}, isPackaged: true })).toEqual({
      webDirectory: null,
      devServerUrl: null,
      devTools: false,
      fullscreen: null,
      updates: true,
    });
  });

  test("--no-updates is honoured in a packaged app: it only takes something away", () => {
    expect(
      parseDesktopOptions({ argv: ["lorahworld", "--no-updates"], env: {}, isPackaged: true }).updates,
    ).toBe(false);
  });

  test("--windowed and --fullscreen choose how to open; the last one wins", () => {
    const open = (...argv: string[]): boolean | null =>
      parseDesktopOptions({ argv, env: {}, isPackaged: true }).fullscreen;
    expect(open("--windowed")).toBe(false);
    expect(open("--fullscreen")).toBe(true);
    expect(open("--fullscreen", "--windowed")).toBe(false);
  });

  test("a developer may point it at an export, a dev server, and open the tools", () => {
    expect(
      parseDesktopOptions({
        argv: ["electron", ".", "--devtools"],
        env: {
          LORAHWORLD_DESKTOP_WEB_DIR: "/tmp/out",
          LORAHWORLD_DESKTOP_DEV_SERVER_URL: "http://localhost:4268/connect",
        },
        isPackaged: false,
      }),
    ).toEqual({
      webDirectory: "/tmp/out",
      // Its origin: the app opens at the title screen
      devServerUrl: "http://localhost:4268",
      devTools: true,
      fullscreen: null,
      updates: true,
    });
  });

  test("a packaged app shows only what it was packaged with", () => {
    expect(
      parseDesktopOptions({
        argv: ["lorahworld", "--devtools", "--windowed"],
        env: {
          LORAHWORLD_DESKTOP_WEB_DIR: "/tmp/evil",
          LORAHWORLD_DESKTOP_DEV_SERVER_URL: "https://evil.test",
        },
        isPackaged: true,
      }),
    ).toEqual({
      webDirectory: null,
      devServerUrl: null,
      devTools: false,
      fullscreen: false,
      updates: true,
    });
  });

  test("refuses a dev server URL that is not a web address", () => {
    for (const url of ["localhost:4268", "file:///tmp/index.html", "nope"]) {
      expect(() =>
        parseDesktopOptions({
          argv: [],
          env: { LORAHWORLD_DESKTOP_DEV_SERVER_URL: url },
          isPackaged: false,
        }),
      ).toThrow(/LORAHWORLD_DESKTOP_DEV_SERVER_URL/);
    }
  });
});
