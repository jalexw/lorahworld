import { describe, expect, test } from "bun:test";
import { parseSetCookie, serializeCookieHeader } from "./session-cookie";

describe("parseSetCookie", () => {
  test("reads the session cookie the token route sets", () => {
    expect(
      parseSetCookie(
        "__Host-schemavaults_refresh_token_lorahworld-client=eyJ.abc.def; Max-Age=2592000; Path=/; HttpOnly; SameSite=Strict; Secure",
      ),
    ).toEqual({
      action: "set",
      name: "__Host-schemavaults_refresh_token_lorahworld-client",
      value: "eyJ.abc.def",
      maxAgeSeconds: 2592000,
    });
  });

  test("a value may hold '='", () => {
    expect(parseSetCookie("token=abc==; Path=/")).toEqual({
      action: "set",
      name: "token",
      value: "abc==",
      maxAgeSeconds: null,
    });
  });

  test("a cleared cookie is a removal", () => {
    expect(parseSetCookie("token=; Max-Age=0; Path=/; HttpOnly")).toEqual({
      action: "remove",
      name: "token",
    });
    expect(parseSetCookie("token=stale; max-age=0")).toEqual({ action: "remove", name: "token" });
    expect(parseSetCookie("token=stale; Max-Age=-1")).toEqual({ action: "remove", name: "token" });
  });

  test("ignores what is not a cookie", () => {
    expect(parseSetCookie("")).toBeNull();
    expect(parseSetCookie("no-equals-sign; Path=/")).toBeNull();
    expect(parseSetCookie("=value")).toBeNull();
  });

  test("an unreadable Max-Age leaves a session cookie", () => {
    expect(parseSetCookie("token=abc; Max-Age=soon")).toEqual({
      action: "set",
      name: "token",
      value: "abc",
      maxAgeSeconds: null,
    });
  });
});

describe("serializeCookieHeader", () => {
  test("presents one cookie", () => {
    expect(serializeCookieHeader("token", "abc")).toBe("token=abc");
  });
});
