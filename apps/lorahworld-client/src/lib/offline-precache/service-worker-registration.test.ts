import { describe, expect, test } from "bun:test";
import { planServiceWorker } from "./service-worker-registration";

describe("planServiceWorker", () => {
  test("registers the build's worker in production", () => {
    expect(
      planServiceWorker({ nodeEnv: "production", buildId: "abc 123", supported: true }),
    ).toEqual({ action: "register", url: "/sw.js?build=abc%20123" });
  });

  test("removes any worker under a development server", () => {
    expect(
      planServiceWorker({ nodeEnv: "development", buildId: "abc", supported: true }),
    ).toEqual({ action: "unregister" });
  });

  test("does nothing without service workers, or without a build id", () => {
    expect(
      planServiceWorker({ nodeEnv: "production", buildId: "abc", supported: false }),
    ).toEqual({ action: "none" });
    expect(
      planServiceWorker({ nodeEnv: "production", buildId: undefined, supported: true }),
    ).toEqual({ action: "none" });
  });

  test("does nothing in a build that ships no worker (a static export)", () => {
    expect(
      planServiceWorker({
        nodeEnv: "production",
        buildId: "abc",
        supported: true,
        shipsWorker: false,
      }),
    ).toEqual({ action: "none" });
  });
});
