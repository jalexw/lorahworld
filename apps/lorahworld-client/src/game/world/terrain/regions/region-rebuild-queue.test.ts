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
