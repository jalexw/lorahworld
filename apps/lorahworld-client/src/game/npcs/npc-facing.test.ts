import { describe, expect, test } from "bun:test";
import {
  NPC_LOOK_AT_PLAYER_RADIUS,
  NPC_TURN_RATE,
  npcDesiredYaw,
  shortestYawDelta,
  turnYawTowards,
} from "./npc-facing";

describe("npcDesiredYaw", () => {
  test("looks at a player close by, and keeps their own facing otherwise", () => {
    expect(npcDesiredYaw([0, 0, 0], 1, [0, 0, 3])).toBeCloseTo(0);
    expect(npcDesiredYaw([0, 0, 0], 1, [3, 0, 0])).toBeCloseTo(Math.PI / 2);
    expect(npcDesiredYaw([0, 0, 0], 1, [NPC_LOOK_AT_PLAYER_RADIUS + 1, 0, 0])).toBe(1);
    expect(npcDesiredYaw([0, 0, 0], 1, null)).toBe(1);
  });
});

describe("turning", () => {
  test("goes round the shorter way", () => {
    expect(shortestYawDelta(3, -3)).toBeCloseTo(2 * Math.PI - 6);
    expect(shortestYawDelta(-3, 3)).toBeCloseTo(6 - 2 * Math.PI);
    expect(shortestYawDelta(0, 1)).toBeCloseTo(1);
  });

  test("at no more than the turning rate a frame, and lands on the target", () => {
    const step = turnYawTowards(0, 2, 0.1);
    expect(step).toBeCloseTo(NPC_TURN_RATE * 0.1);
    expect(turnYawTowards(0, 0.1, 0.1)).toBeCloseTo(0.1);
    expect(turnYawTowards(0, -2, 0.1)).toBeCloseTo(-NPC_TURN_RATE * 0.1);
  });
});
