import { describe, expect, test } from "bun:test";
import { dispatchByKind, type TKindHandlers } from "./dispatch-by-kind";
import { audienceKey, markFirst } from "./once-per-tick";

type TEntry = { kind: "a"; n: number } | { kind: "b"; s: string };

describe("dispatchByKind", () => {
  test("hands each entry, in order, to its kind's handler", () => {
    const heard: string[] = [];
    const handlers: TKindHandlers<TEntry, string[]> = {
      a: (out, entry) => out.push(`a${entry.n}`),
      b: (out, entry) => out.push(`b${entry.s}`),
    };
    dispatchByKind(handlers, heard, [
      { kind: "b", s: "x" },
      { kind: "a", n: 1 },
      { kind: "b", s: "y" },
    ]);
    expect(heard).toEqual(["bx", "a1", "by"]);
  });
});

describe("once per tick", () => {
  test("markFirst is true only the first time a key is marked", () => {
    const sent = new Set<string>();
    expect([markFirst(sent, "a"), markFirst(sent, "a"), markFirst(sent, "b")]).toEqual([
      true,
      false,
      true,
    ]);
  });

  test("audienceKey tells the world and each single player apart", () => {
    expect(audienceKey("a")).not.toBe(audienceKey("a", "b"));
    expect(audienceKey("a", "b")).toBe(audienceKey("a", "b"));
    expect(audienceKey("a", "b")).not.toBe(audienceKey("a", "c"));
  });
});
