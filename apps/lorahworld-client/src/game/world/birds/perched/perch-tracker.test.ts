import { describe, expect, it } from "bun:test";
import type { BlockType } from "@lorahworld/common/Blocks";
import type { IBirdConditions } from "../bird-conditions";
import type { IBirdTerrainSamplers } from "../bird-ground";
import type { BirdKindId } from "../bird-kinds";
import type { IBirdPose } from "../bird-pose";
import { createPerchTracker, type IBirdScarer, type IPerchTrackerInput } from "./perch-tracker";
import { PERCH_GRID, perchSpawnsNear } from "./perch-spawns";
import { PERCH_HOP_RADIUS } from "./perch-groups";

const MEADOW: IBirdTerrainSamplers = { ground: () => 2, water: () => null, surface: () => "GRASS" };
const DAY: IBirdConditions = { hidden: false, cavern: false, day: 1, night: 0, roost: 0 };
/** Mid-slot, past every group's landing. */
const START = 300 * PERCH_GRID.slot_seconds + 30;

function input(now_s: number, scarers: IBirdScarer[] = [], overrides: Partial<IPerchTrackerInput> = {}): IPerchTrackerInput {
  return {
    world_seed: 99,
    now_s,
    camera_x: 0,
    camera_z: 0,
    conditions: DAY,
    samplers: MEADOW,
    blockAt: (): BlockType | undefined => undefined,
    blocks_changed: false,
    scarers,
    ...overrides,
  };
}

interface IDrawn {
  kind: BirdKindId;
  pose: IBirdPose;
}

function frame(tracker: ReturnType<typeof createPerchTracker>, frame_input: IPerchTrackerInput): IDrawn[] {
  const drawn: IDrawn[] = [];
  tracker.update(frame_input, (kind, pose) => drawn.push({ kind, pose: { ...pose } }));
  return drawn;
}

describe("the perch tracker", () => {
  it("brings a few birds down round the camera, hopping on the ground", () => {
    const tracker = createPerchTracker();
    const drawn = frame(tracker, input(START));
    expect(tracker.size).toBeGreaterThan(0);
    expect(drawn.length).toBeGreaterThan(0);
    for (const { kind, pose } of drawn) {
      expect(kind).toBe("songbird");
      expect(pose.y).toBeGreaterThanOrEqual(2);
      expect(pose.fold).toBeGreaterThan(0);
    }
  });

  it("scatters them when a player walks up, and they stay gone for the slot", () => {
    const tracker = createPerchTracker();
    const before = frame(tracker, input(START));
    const near = before.reduce((a, b) => (Math.hypot(a.pose.x, a.pose.z) < Math.hypot(b.pose.x, b.pose.z) ? a : b));
    const walker: IBirdScarer = { x: near.pose.x + 2, y: 2, z: near.pose.z, sprinting: false };
    frame(tracker, input(START + 0.1, [walker]));
    // A second later the startled ones are in the air, fleeing
    const fleeing = frame(tracker, input(START + 1.1, [walker]));
    const airborne = fleeing.filter(({ pose }) => pose.y > 3);
    expect(airborne.length).toBeGreaterThan(0);
    // The player walks off and comes back: no birds where they were scared from
    const scared = perchSpawnsNear(99, 0, 0, 40, START).find(
      (spawn) => Math.hypot(spawn.anchor_x - near.pose.x, spawn.anchor_z - near.pose.z) <= PERCH_HOP_RADIUS + 1e-6,
    )!;
    expect(scared).toBeDefined();
    const away = { ...walker, x: walker.x + 500 };
    frame(tracker, input(START + 6, [away], { camera_x: 500 }));
    const nearScared = ({ pose }: IDrawn): boolean =>
      Math.hypot(pose.x - scared.anchor_x, pose.z - scared.anchor_z) <= PERCH_HOP_RADIUS + 0.1;
    expect(frame(tracker, input(START + 12, [away])).some(nearScared)).toBe(false);
    // ...where a client that never scared them still sees them
    expect(frame(createPerchTracker(), input(START + 12, [away])).some(nearScared)).toBe(true);
  });

  it("sends them off when the rain comes, and lands none in a cavern", () => {
    const tracker = createPerchTracker();
    frame(tracker, input(START));
    frame(tracker, input(START + 0.1, [], { conditions: { ...DAY, day: 0 } }));
    const later = frame(tracker, input(START + 6, [], { conditions: { ...DAY, day: 0 } }));
    expect(later).toHaveLength(0);
    const cavern = createPerchTracker();
    expect(frame(cavern, input(START, [], { conditions: { ...DAY, cavern: true, day: 0, night: 1 } }))).toHaveLength(0);
  });

  it("never lands a group at a player's feet", () => {
    const tracker = createPerchTracker();
    // A crowd standing everywhere round the camera
    const crowd: IBirdScarer[] = [];
    for (let x = -40; x <= 40; x += 5) {
      for (let z = -40; z <= 40; z += 5) {
        crowd.push({ x, y: 2, z, sprinting: false });
      }
    }
    expect(frame(tracker, input(START, crowd))).toHaveLength(0);
  });
});
