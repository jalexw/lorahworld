import { describe, expect, it } from "bun:test";
import { RegionRebuildQueue } from "./region-rebuild-queue";

/** A queue on a fake clock where every rebuild takes `cost_ms`. */
function fakeQueue(cost_ms: number) {
  let clock = 0;
  const rebuilt: string[] = [];
  const queue = new RegionRebuildQueue(() => clock);
  const request = (key: string, x: number, z: number) =>
    queue.request(key, {
      center: [x, z],
      rebuild: () => {
        clock += cost_ms;
        rebuilt.push(key);
      },
    });
  return { queue, rebuilt, request };
}

describe("RegionRebuildQueue", () => {
  it("rebuilds the nearest waiting regions first, within the frame's budget", () => {
    const { queue, rebuilt, request } = fakeQueue(3);
    request("far", 200, 0);
    request("near", 10, 0);
    request("middle", 50, 0);
    // 3 ms each against a 4 ms budget: the nearest, then the next (begun
    // under budget), then the frame is over
    expect(queue.process(0, 0, 4)).toBe(2);
    expect(rebuilt).toEqual(["near", "middle"]);
    expect(queue.process(0, 0, 4)).toBe(1);
    expect(rebuilt).toEqual(["near", "middle", "far"]);
    expect(queue.size).toBe(0);
  });

  it("always rebuilds at least one a frame, however slow", () => {
    const { queue, rebuilt, request } = fakeQueue(50);
    request("a", 0, 0);
    request("b", 1, 0);
    expect(queue.process(0, 0, 4)).toBe(1);
    expect(rebuilt).toEqual(["a"]);
  });

  it("rebuilds a region asked twice before its turn once", () => {
    const { queue, rebuilt, request } = fakeQueue(1);
    request("a", 0, 0);
    request("a", 0, 0);
    queue.process(0, 0);
    expect(rebuilt).toEqual(["a"]);
  });

  it("forgets a cancelled region, but not a newer request for it", () => {
    const { queue, rebuilt, request } = fakeQueue(1);
    const cancelFirst = request("a", 0, 0);
    request("a", 0, 0);
    cancelFirst();
    expect(queue.size).toBe(1);
    request("b", 5, 0)();
    queue.process(0, 0);
    expect(rebuilt).toEqual(["a"]);
  });

  it("counts every region it has rebuilt", () => {
    const { queue, request } = fakeQueue(3);
    expect(queue.rebuilt).toBe(0);
    request("a", 0, 0);
    request("b", 1, 0);
    request("c", 2, 0);
    queue.process(0, 0, 4);
    expect(queue.rebuilt).toBe(2);
    queue.process(0, 0, 4);
    queue.process(0, 0, 4);
    expect(queue.rebuilt).toBe(3);
  });
});

/** A queue whose rebuilds finish when the test says so (the terrain worker's replies). */
function asyncQueue() {
  const finish = new Map<string, () => void>();
  const started: string[] = [];
  const queue = new RegionRebuildQueue(() => 0);
  const request = (key: string, x: number) =>
    queue.request(key, {
      center: [x, 0],
      rebuild: () =>
        new Promise<void>((resolve) => {
          started.push(key);
          finish.set(key, resolve);
        }),
    });
  const settle = async (key: string): Promise<void> => {
    finish.get(key)!();
    await Promise.resolve();
  };
  return { queue, started, request, settle };
}

describe("RegionRebuildQueue with rebuilds that finish later", () => {
  it("starts every waiting region at once, nearest first", () => {
    const { queue, started, request } = asyncQueue();
    request("far", 200);
    request("near", 10);
    request("middle", 50);
    expect(queue.process(0, 0, 4)).toBe(3);
    expect(started).toEqual(["near", "middle", "far"]);
  });

  it("counts a region as waiting until its rebuild settles, and as rebuilt after", async () => {
    const { queue, request, settle } = asyncQueue();
    request("a", 0);
    queue.process(0, 0);
    expect(queue.size).toBe(1);
    expect(queue.rebuilt).toBe(0);
    await settle("a");
    expect(queue.size).toBe(0);
    expect(queue.rebuilt).toBe(1);
  });

  it("holds a region asked again mid-rebuild until that one is back, then rebuilds it once", async () => {
    const { queue, started, request, settle } = asyncQueue();
    request("a", 0);
    queue.process(0, 0);
    request("a", 0);
    request("a", 0);
    expect(queue.size).toBe(1);
    expect(queue.process(0, 0)).toBe(0);
    expect(started).toEqual(["a"]);
    await settle("a");
    expect(queue.size).toBe(1);
    expect(queue.process(0, 0)).toBe(1);
    expect(started).toEqual(["a", "a"]);
    await settle("a");
    expect(queue.size).toBe(0);
    expect(queue.rebuilt).toBe(2);
  });
});
