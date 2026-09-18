import { describe, expect, test } from "bun:test";
import PendingPlayerStateSaves from "./PendingPlayerStateSaves";

const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe("PendingPlayerStateSaves", () => {
  test("a wait ends once the reported save settles", async () => {
    const saves = new PendingPlayerStateSaves({ timeoutMs: 10_000 });
    let done = false;
    const wait = saves.expect("alice").then((): void => {
      done = true;
    });
    expect(saves.awaitedUids).toEqual(["alice"]);

    let release!: () => void;
    const saved = new Promise<void>((resolve): void => {
      release = resolve;
    });
    saves.settle("alice", saved);
    expect(saves.awaitedUids).toEqual([]);
    await flush();
    expect(done).toBeFalse();

    release();
    await wait;
    expect(done).toBeTrue();
  });

  test("a save that was dropped still ends the wait", async () => {
    const saves = new PendingPlayerStateSaves({ timeoutMs: 10_000 });
    const wait = saves.expect("alice");
    const dropped = new Promise<void>((_resolve, reject): void => {
      setTimeout((): void => reject(new Error("dropped")), 0);
    });
    saves.settle("alice", dropped);
    await wait;
  });

  test("expecting the same player twice shares one wait", () => {
    const saves = new PendingPlayerStateSaves({ timeoutMs: 10_000 });
    expect(saves.expect("alice")).toBe(saves.expect("alice"));
    expect(saves.awaitedUids).toEqual(["alice"]);
  });

  test("a report nobody waits for is a no-op", () => {
    const saves = new PendingPlayerStateSaves({ timeoutMs: 10_000 });
    saves.settle("ghost", Promise.resolve());
    expect(saves.awaitedUids).toEqual([]);
  });

  test("a wait gives up after the timeout and says so", async () => {
    const timedOut: string[] = [];
    const saves = new PendingPlayerStateSaves({
      timeoutMs: 5,
      onTimeout: (uid) => timedOut.push(uid),
    });
    await saves.expect("alice");
    expect(timedOut).toEqual(["alice"]);
    expect(saves.awaitedUids).toEqual([]);
  });

  test("settleAll ends every wait when the world goes away", async () => {
    const saves = new PendingPlayerStateSaves({ timeoutMs: 10_000 });
    const waits = Promise.all([saves.expect("alice"), saves.expect("bob")]);
    saves.settleAll();
    await waits;
    expect(saves.awaitedUids).toEqual([]);
  });
});
