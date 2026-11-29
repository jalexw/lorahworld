import { describe, expect, test } from "bun:test";
import {
  CLIENT_VERSION_REFUSED,
  MAX_CLIENT_VERSION_LENGTH,
  describeClientVersionRefusal,
  parseClientVersionRefusal,
  readHandshakeClientVersion,
} from "./client-version-handshake";

describe("readHandshakeClientVersion", () => {
  test("reads the version beside the identity", () => {
    expect(readHandshakeClientVersion({ token: "a.b.c", client_version: "0.0.39" })).toBe("0.0.39");
    expect(readHandshakeClientVersion({ uid: "u", client_version: " 1.2.3 " })).toBe("1.2.3");
  });

  test("a client from before the field presents none", () => {
    expect(readHandshakeClientVersion({ token: "a.b.c" })).toBeNull();
    expect(readHandshakeClientVersion({ token: "a.b.c", password: "x" })).toBeNull();
  });

  test("ignores what is not a short string", () => {
    for (const auth of [
      undefined,
      null,
      "0.0.39",
      { client_version: 39 },
      { client_version: ["0.0.39"] },
      { client_version: "" },
      { client_version: "   " },
      { client_version: "1".repeat(MAX_CLIENT_VERSION_LENGTH + 1) },
    ]) {
      expect(readHandshakeClientVersion(auth)).toBeNull();
    }
  });
});

describe("parseClientVersionRefusal", () => {
  test("reads the refusal a server sends", () => {
    const refusal = {
      code: CLIENT_VERSION_REFUSED,
      client_version: "0.0.38",
      accepted_client_versions: ">=0.0.39",
    };
    expect(parseClientVersionRefusal(refusal)).toEqual(refusal);
    expect(parseClientVersionRefusal({ ...refusal, client_version: null })?.client_version).toBeNull();
  });

  test("any other connection error is not one", () => {
    for (const data of [undefined, null, "nope", { code: "unauthorized" }, { code: CLIENT_VERSION_REFUSED }]) {
      expect(parseClientVersionRefusal(data)).toBeNull();
    }
  });
});

describe("describeClientVersionRefusal", () => {
  test("says what the server accepts, what the client is, and what to do", () => {
    const message = describeClientVersionRefusal({
      client_version: "0.0.38",
      accepted_client_versions: ">=0.0.39",
    });
    expect(message).toContain("version 0.0.38");
    expect(message).toContain(">=0.0.39");
    expect(message).toContain("update the app");
  });

  test("a client too old to say its version is told so", () => {
    expect(
      describeClientVersionRefusal({ client_version: null, accepted_client_versions: ">=0.0.39" }),
    ).toContain("too old to say its version");
  });
});
