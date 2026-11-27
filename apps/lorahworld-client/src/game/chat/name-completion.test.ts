import { describe, expect, test } from "bun:test";
import { completePlayerName } from "./name-completion";

const ONLINE = ["Lorah", "Sir Wren", "Wren", "lorelei"];

describe("completePlayerName", () => {
  test("completes the name being typed, any case, with a space after it", () => {
    expect(completePlayerName("/msg sir w", ONLINE, null)?.completed).toBe("/msg Sir Wren ");
    expect(completePlayerName("hi wr", ONLINE, null)?.completed).toBe("hi Wren ");
  });

  test("Tab again cycles through every name that fits, and round", () => {
    const first = completePlayerName("/msg lor", ONLINE, null);
    expect(first?.candidates).toEqual(["Lorah", "lorelei"]);
    expect(first?.completed).toBe("/msg Lorah ");
    const second = completePlayerName(first!.completed, ONLINE, first);
    expect(second?.completed).toBe("/msg lorelei ");
    const third = completePlayerName(second!.completed, ONLINE, second);
    expect(third?.completed).toBe("/msg Lorah ");
  });

  test("typing after a completion starts afresh", () => {
    const first = completePlayerName("/msg lor", ONLINE, null);
    expect(completePlayerName("/msg Lorah hi w", ONLINE, first)?.completed).toBe(
      "/msg Lorah hi Wren ",
    );
  });

  test("nothing to complete, or nobody it fits", () => {
    expect(completePlayerName("", ONLINE, null)).toBeNull();
    expect(completePlayerName("/msg ", ONLINE, null)).toBeNull();
    expect(completePlayerName("/msg zed", ONLINE, null)).toBeNull();
  });
});
