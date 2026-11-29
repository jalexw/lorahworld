import { describe, expect, test } from "bun:test";
import { withClientVersion, withGameServerPassword } from "./GameServerHandshakeAuth";

const UID = "22222222-2222-2222-2222-222222222222" as const;

describe("withGameServerPassword", () => {
  test("attaches the password to an access token handshake", () => {
    expect(withGameServerPassword({ token: "some.jwt" }, "hunter2")).toEqual({
      token: "some.jwt",
      password: "hunter2",
    });
  });

  test("attaches the password to an insecure dev uid handshake", () => {
    expect(withGameServerPassword({ uid: UID }, "hunter2")).toEqual({
      uid: UID,
      password: "hunter2",
    });
  });

  test.each([undefined, "", "   "])(
    "omits the password field entirely when the setting is %p",
    (game_server_password) => {
      const payload = withGameServerPassword({ token: "some.jwt" }, game_server_password);
      expect(payload).toEqual({ token: "some.jwt" });
      expect("password" in payload).toBe(false);
    },
  );

  test("trims surrounding whitespace to match the server's parsing", () => {
    expect(withGameServerPassword({ uid: UID }, "  hunter2\n")).toEqual({
      uid: UID,
      password: "hunter2",
    });
  });

  test("keeps whitespace inside the password", () => {
    expect(withGameServerPassword({ uid: UID }, "two words")).toEqual({
      uid: UID,
      password: "two words",
    });
  });

  test("does not mutate the identity it was given", () => {
    const identity = { token: "some.jwt" };
    withGameServerPassword(identity, "hunter2");
    expect(identity).toEqual({ token: "some.jwt" });
  });
});

describe("withClientVersion", () => {
  test("presents the client's version beside the identity and the password", () => {
    expect(
      withClientVersion(withGameServerPassword({ token: "some.jwt" }, "hunter2"), "0.0.39"),
    ).toEqual({ token: "some.jwt", password: "hunter2", client_version: "0.0.39" });
  });

  test("leaves the field off when the build does not know its version", () => {
    const payload = withClientVersion({ uid: UID }, null);
    expect(payload).toEqual({ uid: UID });
    expect("client_version" in payload).toBe(false);
    expect(withClientVersion({ uid: UID }, "")).toEqual({ uid: UID });
  });

  test("does not mutate the payload it was given", () => {
    const payload = { token: "some.jwt" };
    withClientVersion(payload, "0.0.39");
    expect(payload).toEqual({ token: "some.jwt" });
  });
});
