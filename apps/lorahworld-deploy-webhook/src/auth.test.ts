import { describe, expect, test } from "bun:test";
import { isAuthorized, secretsMatch } from "./auth";

const SECRET = "correct-horse-battery-staple";

function request(headers?: Record<string, string>): Request {
  return new Request("http://localhost/lorahworld.update", { method: "POST", headers });
}

describe("secretsMatch", () => {
  test("matches equal secrets", () => {
    expect(secretsMatch(SECRET, SECRET)).toBe(true);
  });

  test("rejects different secrets, including different lengths", () => {
    expect(secretsMatch("wrong", SECRET)).toBe(false);
    expect(secretsMatch(SECRET + "x", SECRET)).toBe(false);
    expect(secretsMatch("", SECRET)).toBe(false);
  });
});

describe("isAuthorized", () => {
  test("accepts a valid bearer token", () => {
    expect(isAuthorized(request({ authorization: `Bearer ${SECRET}` }), SECRET)).toBe(true);
  });

  test("accepts a case-insensitive scheme", () => {
    expect(isAuthorized(request({ authorization: `bearer ${SECRET}` }), SECRET)).toBe(true);
  });

  test("rejects a missing header", () => {
    expect(isAuthorized(request(), SECRET)).toBe(false);
  });

  test("rejects the wrong secret", () => {
    expect(isAuthorized(request({ authorization: "Bearer nope" }), SECRET)).toBe(false);
  });

  test("rejects other auth schemes", () => {
    expect(
      isAuthorized(request({ authorization: `Basic ${btoa(`user:${SECRET}`)}` }), SECRET),
    ).toBe(false);
  });

  test("rejects a bare secret without the Bearer scheme", () => {
    expect(isAuthorized(request({ authorization: SECRET }), SECRET)).toBe(false);
  });
});
