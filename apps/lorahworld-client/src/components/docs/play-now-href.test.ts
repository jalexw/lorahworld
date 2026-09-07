import { describe, expect, test } from "bun:test";
import { resolvePlayNowHref } from "./play-now-href";

const CONNECT = "/connect";
const LOGIN = "/auth/login";

describe("resolvePlayNowHref", () => {
  test("sends a signed-in visitor to the connect form", () => {
    expect(
      resolvePlayNowHref({
        allow_insecure_dev_uid: false,
        authenticated: true,
        connect_uri: CONNECT,
        login_uri: LOGIN,
      }),
    ).toBe(CONNECT);
  });

  test("sends a signed-out visitor to the login page", () => {
    expect(
      resolvePlayNowHref({
        allow_insecure_dev_uid: false,
        authenticated: false,
        connect_uri: CONNECT,
        login_uri: LOGIN,
      }),
    ).toBe(LOGIN);
  });

  test("skips login entirely when insecure dev uid auth is enabled", () => {
    for (const authenticated of [true, false]) {
      expect(
        resolvePlayNowHref({
          allow_insecure_dev_uid: true,
          authenticated,
          connect_uri: CONNECT,
          login_uri: LOGIN,
        }),
      ).toBe(CONNECT);
    }
  });

  test("returns the configured uris rather than hard-coded routes", () => {
    expect(
      resolvePlayNowHref({
        allow_insecure_dev_uid: false,
        authenticated: false,
        connect_uri: "/elsewhere",
        login_uri: "/custom/login",
      }),
    ).toBe("/custom/login");
    expect(
      resolvePlayNowHref({
        allow_insecure_dev_uid: false,
        authenticated: true,
        connect_uri: "/elsewhere",
        login_uri: "/custom/login",
      }),
    ).toBe("/elsewhere");
  });
});
