import { describe, expect, test } from "bun:test";
import { z } from "zod";
import {
  createPlayerAppearanceDefinitionSchema,
  getCharacterHeightScale,
  getPlayerHitboxCenterHeight,
  getPlayerHitboxRadius,
  PlayerModelShape,
} from "@lorahworld/common/player";
import { GOBLIN_APPEARANCE, getMobTypeDefinition } from "@lorahworld/common/Combat";
import {
  GOBLIN_HEAD_RADIUS,
  GOBLIN_HEALTH_BAR_HEIGHT,
  GOBLIN_HORN_LENGTH,
  GOBLIN_HORN_PLACEMENTS,
  GOBLIN_HORN_TIP_Y,
  getGoblinHornPlacement,
} from "./goblin-rig";

function length(v: readonly [number, number, number]): number {
  return Math.hypot(v[0], v[1], v[2]);
}

describe("goblin appearance", () => {
  test("is a complete appearance the shared schema accepts", () => {
    const schema = createPlayerAppearanceDefinitionSchema(z);
    expect(schema.parse(GOBLIN_APPEARANCE)).toEqual(GOBLIN_APPEARANCE);
  });

  test("is green-skinned and short", () => {
    const channel = (offset: number): number =>
      parseInt(GOBLIN_APPEARANCE.skinColor.slice(offset, offset + 2), 16);
    const [r, g, b]: [number, number, number] = [
      channel(1),
      channel(3),
      channel(5),
    ];
    expect(g).toBeGreaterThan(r);
    expect(g).toBeGreaterThan(b);
    expect(getCharacterHeightScale(GOBLIN_APPEARANCE)).toBeLessThan(1);
  });

  test("the goblin's hitbox is a player's hitbox at its height", () => {
    const goblin = getMobTypeDefinition("goblin");
    const scale: number = getCharacterHeightScale(GOBLIN_APPEARANCE);
    // (a classic-rig player of default height's, scaled down)
    expect(goblin.hit_radius).toBeCloseTo(getPlayerHitboxRadius({}) * scale);
    expect(goblin.hitbox_center_height).toBeCloseTo(
      getPlayerHitboxCenterHeight({}) * scale,
    );
  });
});

describe("goblin horns", () => {
  test("mirror each other across the head", () => {
    const left = getGoblinHornPlacement(-1);
    const right = getGoblinHornPlacement(1);
    expect(left.position[0]).toBeCloseTo(-right.position[0]);
    expect(left.position[1]).toBeCloseTo(right.position[1]);
    expect(left.position[2]).toBeCloseTo(right.position[2]);
    expect(left.tip[0]).toBeLessThan(0);
    expect(right.tip[0]).toBeGreaterThan(0);
  });

  test("grow out of the top of the skull, sweeping back", () => {
    for (const placement of GOBLIN_HORN_PLACEMENTS) {
      // The tip is a horn's length past a base buried just under the skin
      expect(length(placement.tip)).toBeGreaterThan(
        GOBLIN_HEAD_RADIUS + GOBLIN_HORN_LENGTH * 0.8,
      );
      expect(length(placement.tip)).toBeLessThan(
        GOBLIN_HEAD_RADIUS + GOBLIN_HORN_LENGTH,
      );
      // The centre of the cone straddles the skull, so the base is buried
      expect(length(placement.position)).toBeLessThan(
        GOBLIN_HEAD_RADIUS + GOBLIN_HORN_LENGTH / 2,
      );
      // Up and behind the crown, never in front of the face
      expect(placement.tip[1]).toBeGreaterThan(GOBLIN_HEAD_RADIUS);
      expect(placement.tip[2]).toBeLessThan(0);
    }
    expect(GOBLIN_HORN_TIP_Y).toBeGreaterThan(GOBLIN_HEAD_RADIUS);
  });

  test("the health bar clears the horn tips", () => {
    const joints = new PlayerModelShape({ bodyType: GOBLIN_APPEARANCE.bodyType });
    const scale: number = getCharacterHeightScale(GOBLIN_APPEARANCE);
    const hornTopY: number =
      (joints.head.y + GOBLIN_APPEARANCE.headScale * GOBLIN_HORN_TIP_Y) * scale;
    expect(GOBLIN_HEALTH_BAR_HEIGHT).toBeGreaterThan(hornTopY);
    expect(GOBLIN_HEALTH_BAR_HEIGHT).toBeLessThan(hornTopY + 0.5);
  });
});
