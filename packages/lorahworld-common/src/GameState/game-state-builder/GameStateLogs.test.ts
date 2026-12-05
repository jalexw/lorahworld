import { describe, expect, test } from "bun:test";
import GameStateLogs from "./GameStateLogs";

describe("GameStateLogs", () => {
  test("drains a log's entries in the order they were pushed, emptying it", () => {
    const logs = new GameStateLogs();
    logs.push("inventory", { kind: "inventoryUpdated", uid: "a" });
    logs.push("inventory", { kind: "equipmentUpdated", uid: "b" });
    expect(logs.drain("inventory").map((entry) => entry.kind)).toEqual(["inventoryUpdated", "equipmentUpdated"]);
    expect(logs.drain("inventory")).toEqual([]);
  });

  test("keeps each log apart", () => {
    const logs = new GameStateLogs();
    logs.push("inventory", { kind: "inventoryUpdated", uid: "a" });
    expect(logs.drain("combat")).toEqual([]);
    expect(logs.drain("inventory")).toEqual([{ kind: "inventoryUpdated", uid: "a" }]);
  });

  test("a callback from to() keeps recording into the log across drains", () => {
    const logs = new GameStateLogs();
    const logInventory = logs.to("inventory");
    logInventory({ kind: "inventoryUpdated", uid: "a" });
    const first = logs.drain("inventory");
    logInventory({ kind: "inventoryUpdated", uid: "b" });
    expect(first).toEqual([{ kind: "inventoryUpdated", uid: "a" }]);
    expect(logs.drain("inventory")).toEqual([{ kind: "inventoryUpdated", uid: "b" }]);
  });
});
