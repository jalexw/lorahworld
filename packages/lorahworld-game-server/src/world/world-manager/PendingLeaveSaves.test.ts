import { describe, expect, test } from "bun:test";
import PendingLeaveSaves from "./PendingLeaveSaves";

function deferred(): { promise: Promise<void>; resolve: () => void } {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe("PendingLeaveSaves", () => {
  test("holds a save until it settles", async () => {
    const saves = new PendingLeaveSaves();
    const save = deferred();
    saves.track("u", save.promise);
    expect(saves.pending("u")).toBe(save.promise);
    save.resolve();
    await flush();
    expect(saves.pending("u")).toBeUndefined();
  });

  test("a newer save is not forgotten when an older one settles", async () => {
    const saves = new PendingLeaveSaves();
    const older = deferred();
    const newer = deferred();
    saves.track("u", older.promise);
    saves.track("u", newer.promise);
    older.resolve();
    await flush();
    expect(saves.pending("u")).toBe(newer.promise);
  });

  test("clear forgets every save", () => {
    const saves = new PendingLeaveSaves();
    saves.track("u", deferred().promise);
    saves.clear();
    expect(saves.pending("u")).toBeUndefined();
  });
});
