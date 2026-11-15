import { describe, expect, test } from "bun:test";
import { TerrainQueryQueue, type IEnqueueTerrainQueryOpts, type TChunkPair } from "./TerrainQueryQueue";

const NEAR_ORIGIN: IEnqueueTerrainQueryOpts = {
  is_admin: false,
  center: [0, 0],
  max_owed: 1000,
  max_radius: 14,
};

function drain(queue: TerrainQueryQueue, uid: string): TChunkPair[] {
  const taken: TChunkPair[] = [];
  for (let pair = queue.shift(uid); pair; pair = queue.shift(uid)) {
    taken.push(pair);
  }
  return taken;
}

describe("TerrainQueryQueue", () => {
  test("owes a chunk asked for twice once", () => {
    const queue = new TerrainQueryQueue();
    queue.enqueue("a", [[1, 0], [2, 0]], NEAR_ORIGIN);
    queue.enqueue("a", [[2, 0], [3, 0]], NEAR_ORIGIN);
    expect(queue.owedCount("a")).toBe(3);
    expect(drain(queue, "a")).toEqual([[1, 0], [2, 0], [3, 0]]);
    expect(queue.owedCount()).toBe(0);
    // Once sent, asking again owes it again (the client lost it)
    queue.enqueue("a", [[2, 0]], NEAR_ORIGIN);
    expect(queue.owedCount("a")).toBe(1);
  });

  test("sends the chunks nearest the player first", () => {
    const queue = new TerrainQueryQueue();
    queue.enqueue("a", [[9, 9], [0, 3], [5, 0], [1, 1]], NEAR_ORIGIN);
    queue.enqueue("a", [[0, 1]], { ...NEAR_ORIGIN, center: [0, 0] });
    expect(drain(queue, "a")).toEqual([[0, 1], [1, 1], [0, 3], [5, 0], [9, 9]]);
  });

  test("remembers how far the latest query reached, up to the cap", () => {
    const queue = new TerrainQueryQueue();
    expect(queue.queryRadius("a")).toBeUndefined();
    queue.enqueue("a", [[10, -3], [4, 0]], { ...NEAR_ORIGIN, center: [2, 0] });
    expect(queue.queryRadius("a")).toBe(8);
    queue.enqueue("a", [[40, 0]], NEAR_ORIGIN);
    expect(queue.queryRadius("a")).toBe(14);
    // An admin asking from afar (no position) teaches nothing about a render distance
    queue.enqueue("b", [[100, 100]], { ...NEAR_ORIGIN, is_admin: true, center: null });
    expect(queue.queryRadius("b")).toBeUndefined();
    expect(queue.isAdmin("b")).toBe(true);
  });

  test("owes at most max_owed chunks, dropping the farthest", () => {
    const queue = new TerrainQueryQueue();
    const row: TChunkPair[] = Array.from({ length: 10 }, (_, x) => [9 - x, 0]);
    queue.enqueue("a", row, { ...NEAR_ORIGIN, max_owed: 4 });
    expect(drain(queue, "a")).toEqual([[0, 0], [1, 0], [2, 0], [3, 0]]);
    // Dropped chunks are not remembered as owed
    queue.enqueue("a", [[9, 0]], NEAR_ORIGIN);
    expect(queue.owedCount("a")).toBe(1);
  });

  test("takes turns starting one player further along each time", () => {
    const queue = new TerrainQueryQueue();
    for (const uid of ["a", "b", "c"]) {
      queue.enqueue(uid, [[1, 1]], NEAR_ORIGIN);
    }
    expect(queue.playersInTurn()).toEqual(["a", "b", "c"]);
    expect(queue.playersInTurn()).toEqual(["b", "c", "a"]);
    expect(queue.playersInTurn()).toEqual(["c", "a", "b"]);
    expect(queue.playersInTurn()).toEqual(["a", "b", "c"]);
  });

  test("clears what is owed but keeps the render distance; forgetting drops both", () => {
    const queue = new TerrainQueryQueue();
    queue.enqueue("a", [[3, 0]], NEAR_ORIGIN);
    queue.clear("a");
    expect(queue.owedCount("a")).toBe(0);
    expect(queue.queryRadius("a")).toBe(3);
    queue.enqueue("a", [[3, 0]], NEAR_ORIGIN);
    queue.forget("a");
    expect(queue.owedCount("a")).toBe(0);
    expect(queue.queryRadius("a")).toBeUndefined();
    expect(queue.playersInTurn()).toEqual([]);
  });
});
