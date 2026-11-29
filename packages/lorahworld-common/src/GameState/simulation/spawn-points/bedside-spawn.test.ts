import { describe, expect, test } from "bun:test";
import { terrainOnlyWorldCollision } from "@/physics/collision/WorldCollision";
import { getPlayerCollisionBody } from "@/player/character-metrics";
import { DefaultCharacterAppearance } from "@/player";
import { bedsideCells, findBedsideSpawnPosition } from "./bedside-spawn";

const body = getPlayerCollisionBody(DefaultCharacterAppearance);

describe("waking beside a bed", () => {
  test("the foot first, then the sides, then the head", () => {
    expect(bedsideCells([0, 0, 0], "south")).toEqual([
      [0, 0, 1],
      [-1, 0, 0],
      [1, 0, 0],
      [0, 0, -1],
    ]);
  });

  test("on smooth ground the bed's own ground is the measure, not its cell's floor", () => {
    // A bed in cell y = -1 on ground at -0.2 (0.8 above the cell's floor),
    // or in cell y = 2 on ground at 2.6: the open, level ground at its
    // foot is where its sleeper wakes, not inside the bed
    for (const [cell_y, ground] of [
      [-1, -0.2],
      [2, 2.6],
      [0, 0.3],
    ] as const) {
      const collision = terrainOnlyWorldCollision(() => ground);
      expect(findBedsideSpawnPosition(collision, [4, cell_y, 4], "east", body)).toEqual([5.5, cell_y, 4.5]);
    }
  });

  test("a bed against a hillside wakes its sleeper on the side still level with it", () => {
    // The ground rises steeply east of x = 5
    const collision = terrainOnlyWorldCollision((x) => (x >= 5 ? 3 : 0.4));
    const [x, , z] = findBedsideSpawnPosition(collision, [4, 0, 4], "east", body);
    expect(x).toBeLessThan(5);
    expect([x, z]).not.toEqual([4.5, 4.5]);
  });
});
