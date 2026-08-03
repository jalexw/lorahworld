import { describe, expect, test } from "bun:test";
import timingSafeCompare from "./timingSafeCompare";

const SECRET = "correct-horse-battery-staple" as const;

describe("timingSafeCompare", () => {
  test("matches identical secrets", () => {
    expect(timingSafeCompare(SECRET, SECRET)).toBe(true);
  });

  test("matches two equal but distinct string instances", () => {
    expect(timingSafeCompare([...SECRET].join(""), SECRET)).toBe(true);
  });

  test("matches empty against empty", () => {
    expect(timingSafeCompare("", "")).toBe(true);
  });

  test.each([
    ["a completely different secret", "totally-different"],
    ["a prefix of the secret", SECRET.slice(0, -1)],
    ["the secret with an extra character", `${SECRET}x`],
    ["a differently cased secret", SECRET.toUpperCase()],
    ["a whitespace-padded secret", ` ${SECRET} `],
    ["the empty string", ""],
    ["a much longer string", "x".repeat(4096)],
  ])("rejects %s", (_description, presented) => {
    expect(timingSafeCompare(presented, SECRET)).toBe(false);
  });

  test("compares unicode secrets by their utf-8 bytes", () => {
    expect(timingSafeCompare("pässwörd–🔒", "pässwörd–🔒")).toBe(true);
    expect(timingSafeCompare("passwörd", "pässwörd")).toBe(false);
  });

  test("does not throw on differing lengths (hashed before comparison)", () => {
    expect(() => timingSafeCompare("a", "a-much-longer-secret")).not.toThrow();
  });
});
