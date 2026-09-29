import { describe, expect, it } from "bun:test";
import {
  blockCellKey,
  createWorldBlock,
  type WorldBlockDefinition,
} from "@lorahworld/common/Blocks";
import { BEE_RESELECT_DISTANCE, createBeeSwarmTracker } from "./bee-swarm-tracker";

function blockMapOf(blocks: WorldBlockDefinition[]): Record<string, WorldBlockDefinition> {
  return Object.fromEntries(blocks.map((block) => [blockCellKey(...block.position), block]));
}

const MEADOW = blockMapOf([
  createWorldBlock("BEE_HIVE", [0, 3, 0]),
  createWorldBlock("ROSE", [2, 1, 1]),
  createWorldBlock("BEE_HIVE", [30, 3, 0]),
]);

describe("bee swarm tracker", () => {
  it("keeps its selection while the viewer stays put and the blocks are unchanged", () => {
    const tracker = createBeeSwarmTracker();
    const first = tracker.update(MEADOW, 0, 2, 0);
    expect(first.map((swarm) => swarm.key)).toEqual(["0,3,0", "30,3,0"]);
    expect(tracker.update(MEADOW, BEE_RESELECT_DISTANCE * 0.9, 2, 0)).toBe(first);
  });

  it("re-ranks the hives once the viewer has moved a couple of units", () => {
    const tracker = createBeeSwarmTracker({ selection: { limit: 1 } });
    expect(tracker.update(MEADOW, 0, 2, 0).map((swarm) => swarm.key)).toEqual(["0,3,0"]);
    let x = 0;
    while (x < 30) {
      x += BEE_RESELECT_DISTANCE * 0.9;
      tracker.update(MEADOW, x, 2, 0);
    }
    expect(tracker.update(MEADOW, x, 2, 0).map((swarm) => swarm.key)).toEqual(["30,3,0"]);
  });

  it("keeps a hive's flowers while the blocks are unchanged", () => {
    const tracker = createBeeSwarmTracker();
    const before = tracker.update(MEADOW, 0, 2, 0);
    const after = tracker.update(MEADOW, BEE_RESELECT_DISTANCE * 1.5, 2, 0);
    expect(after).not.toBe(before);
    expect(after[0]!.flowers).toBe(before[0]!.flowers);
    expect(after[0]!.flowers).toEqual([[2, 1, 1]]);
  });

  it("re-selects when the block map changes", () => {
    const tracker = createBeeSwarmTracker();
    tracker.update(MEADOW, 0, 2, 0);
    const planted = { ...MEADOW, [blockCellKey(-1, 2, 3)]: createWorldBlock("TULIP", [-1, 2, 3]) };
    const swarms = tracker.update(planted, 0, 2, 0);
    expect(swarms[0]!.flowers).toHaveLength(2);
    const { [blockCellKey(30, 3, 0)]: _gone, ...broken } = planted;
    expect(tracker.update(broken, 0, 2, 0)).toHaveLength(1);
  });

  it("measures only the frames that actually re-select", () => {
    const labels: string[] = [];
    const tracker = createBeeSwarmTracker({
      measure: (label, fn) => {
        labels.push(label);
        return fn();
      },
    });
    for (let frame = 0; frame < 10; frame++) {
      tracker.update(MEADOW, frame * 0.01, 2, 0);
    }
    tracker.update({ ...MEADOW }, 0, 2, 0);
    expect(labels).toEqual(["bees.select", "bees.select"]);
  });

  it("selects nothing in a world without hives", () => {
    const tracker = createBeeSwarmTracker();
    expect(tracker.update(blockMapOf([createWorldBlock("ROSE", [0, 0, 0])]), 0, 0, 0)).toEqual([]);
  });
});
