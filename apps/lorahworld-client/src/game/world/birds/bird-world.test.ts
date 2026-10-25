import { describe, expect, it } from "bun:test";
import type { BlockType } from "@lorahworld/common/Blocks";
import type { IBirdConditions } from "./bird-conditions";
import type { IBirdTerrainSamplers } from "./bird-ground";
import type { BirdKindId } from "./bird-kinds";
import { createBirdWorld, type IBirdWorldInput } from "./bird-world";

const MEADOW: IBirdTerrainSamplers = { ground: () => 2, water: () => null, surface: () => "GRASS" };
const NOON: IBirdConditions = { hidden: false, cavern: false, day: 1, night: 0, roost: 0 };
const START = 1_000_000;

function input(now_s: number, overrides: Partial<IBirdWorldInput> = {}): IBirdWorldInput {
  return {
    world: "lorahworld",
    world_seed: 42,
    now_s,
    camera_x: 0,
    camera_z: 0,
    view_distance: 120,
    conditions: NOON,
    samplers: MEADOW,
    blockAt: (): BlockType | undefined => undefined,
    blocks_changed: false,
    findNest: () => null,
    scarers: [],
    ...overrides,
  };
}

/** Run a world for some seconds; what the last frame drew, by kind. */
function run(world = createBirdWorld(), from = START, seconds = 6, overrides: Partial<IBirdWorldInput> = {}) {
  let drawn = new Map<BirdKindId, number>();
  for (let t = 0; t <= seconds; t += 1 / 30) {
    drawn = new Map();
    world.update(input(from + t, overrides), (kind) => drawn.set(kind, (drawn.get(kind) ?? 0) + 1));
  }
  return { world, drawn };
}

describe("the bird world", () => {
  it("fills a meadow at noon with flocks and birds hopping about", () => {
    const { drawn } = run();
    expect((drawn.get("songbird") ?? 0) + (drawn.get("swallow") ?? 0)).toBeGreaterThan(0);
    expect(drawn.get("bat") ?? 0).toBe(0);
    expect(drawn.get("gull") ?? 0).toBe(0);
  });

  it("draws nothing under water or before the world is known", () => {
    expect(run(createBirdWorld(), START, 3, { conditions: { ...NOON, hidden: true } }).drawn.size).toBe(0);
    expect(run(createBirdWorld(), START, 3, { world: null }).drawn.size).toBe(0);
  });

  it("starts afresh after a world swap or a jump of the clock", () => {
    const { world } = run();
    // Night falls in an instant (an admin's /time): the day's birds are gone at once, not faded out
    let drawn = 0;
    world.update(input(START + 3600, { conditions: { ...NOON, day: 0, night: 1 } }), (kind) => {
      drawn += kind === "bat" ? 0 : 1;
    });
    expect(drawn).toBe(0);
    drawn = 0;
    world.update(input(START + 6.1, { world: "elsewhere", conditions: { ...NOON, day: 0 } }), () => drawn++);
    expect(drawn).toBe(0);
  });
});
