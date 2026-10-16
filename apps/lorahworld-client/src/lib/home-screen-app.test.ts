import { describe, expect, test } from "bun:test";
import { isHomeScreenApp } from "./home-screen-app";

describe("isHomeScreenApp", () => {
  test("an Apple web app is one by navigator.standalone alone", () => {
    expect(
      isHomeScreenApp({ navigatorStandalone: true, displayModeMatches: false }),
    ).toBe(true);
  });

  test("an installed web app is one by its display mode", () => {
    expect(
      isHomeScreenApp({ navigatorStandalone: undefined, displayModeMatches: true }),
    ).toBe(true);
  });

  test("a browser tab is not one — a Safari tab or any other browser", () => {
    expect(
      isHomeScreenApp({ navigatorStandalone: false, displayModeMatches: false }),
    ).toBe(false);
    expect(
      isHomeScreenApp({ navigatorStandalone: undefined, displayModeMatches: false }),
    ).toBe(false);
  });
});
