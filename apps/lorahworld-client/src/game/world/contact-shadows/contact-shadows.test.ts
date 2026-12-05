import { describe, expect, test } from "bun:test";
import { Object3D } from "three";
import { getMobTypeDefinition, mobTypeIds } from "@lorahworld/common/Combat";
import { getCharacterStandingHeight } from "@lorahworld/common/player";
import DefaultCharacterAppearance from "@/lib/DefaultCharacterAppearance";
import {
  advanceContactShadowStrength,
  CONTACT_SHADOW_EASE_SECONDS,
  contactShadowBodies,
  isShownInScene,
  registerContactShadowBody,
} from "./contact-shadow-bodies";
import {
  CONTACT_SHADOW_FADE_HEIGHT,
  CONTACT_SHADOW_LIFT,
  CONTACT_SHADOW_MAX_DROP,
  CONTACT_SHADOW_RADIUS_SCALE,
  createContactShadowPlacement,
  findBlockTopBelow,
  placeContactShadow,
  type IContactShadowWorld,
} from "./contact-shadow-placement";
import { characterContactShadowRadius, mobContactShadowRadius } from "./contact-shadow-radius";
import {
  CONTACT_SHADOW_OPACITY,
  CONTACT_SHADOW_UNDER_REAL_SHADOW,
  resolveContactShadowStrength,
} from "./contact-shadow-strength";

/** A world of flat terrain at `ground`, with the solid block cells listed as "x,y,z". */
function world(ground: number | ((x: number, z: number) => number), blocks: string[] = []): IContactShadowWorld {
  const solid = new Set(blocks);
  return {
    sampleTerrainHeight: typeof ground === "number" ? (): number => ground : ground,
    isSolidBlockAt: (x, y, z): boolean => solid.has(`${x},${y},${z}`),
  };
}

function place(x: number, y: number, z: number, w: IContactShadowWorld, radius: number = 0.4) {
  return placeContactShadow(x, y, z, radius, w, createContactShadowPlacement());
}

describe("contact shadow placement", () => {
  test("a body standing on flat ground casts a full, level shadow just over it", () => {
    const shadow = place(3.5, 2, -1.5, world(2));
    expect(shadow.visible).toBe(true);
    expect(shadow.opacity).toBeCloseTo(1, 6);
    expect(shadow.x).toBeCloseTo(3.5, 6);
    expect(shadow.z).toBeCloseTo(-1.5, 6);
    expect(shadow.y).toBeCloseTo(2 + CONTACT_SHADOW_LIFT, 6);
    expect([shadow.normal_x, shadow.normal_y, shadow.normal_z]).toEqual([-0, 1, -0]);
    expect(shadow.radius).toBeCloseTo(0.4 * CONTACT_SHADOW_RADIUS_SCALE, 6);
  });

  test("rising off the ground, the shadow stays down, spreads and fades away", () => {
    const w = world(0);
    const grounded = place(0, 0, 0, w);
    const jumping = place(0, 1.2, 0, w);
    const high = place(0, CONTACT_SHADOW_FADE_HEIGHT * 0.8, 0, w);
    expect(jumping.y).toBeCloseTo(grounded.y, 6);
    expect(jumping.radius).toBeGreaterThan(grounded.radius);
    expect(jumping.opacity).toBeLessThan(grounded.opacity);
    expect(jumping.opacity).toBeGreaterThan(high.opacity);
    expect(place(0, CONTACT_SHADOW_FADE_HEIGHT, 0, w).visible).toBe(false);
    expect(place(0, 40, 0, w).visible).toBe(false);
  });

  test("a block under the feet takes the shadow off the terrain below it", () => {
    // Standing on a block whose top is at 4, over ground at 0
    const shadow = place(0.5, 4, 0.5, world(0, ["0,3,0"]));
    expect(shadow.y).toBeCloseTo(4 + CONTACT_SHADOW_LIFT, 6);
    expect(shadow.opacity).toBeCloseTo(1, 6);
    // Two up from it, it still falls on the block, fainter
    const above = place(0.5, 6, 0.5, world(0, ["0,3,0"]));
    expect(above.y).toBeCloseTo(4 + CONTACT_SHADOW_LIFT, 6);
    expect(above.opacity).toBeLessThan(1);
  });

  test("the block search looks a few cells down and no further", () => {
    const solidAt = (cell_y: number) => (x: number, y: number, z: number): boolean =>
      x === 0 && z === 0 && y === cell_y;
    expect(findBlockTopBelow(0.5, 10, 0.5, solidAt(9))).toBe(10);
    expect(findBlockTopBelow(0.5, 10, 0.5, solidAt(10 - CONTACT_SHADOW_MAX_DROP))).toBe(
      11 - CONTACT_SHADOW_MAX_DROP,
    );
    expect(findBlockTopBelow(0.5, 10, 0.5, solidAt(9 - CONTACT_SHADOW_MAX_DROP))).toBeNull();
    // A neighbouring column's block is not under the feet
    expect(findBlockTopBelow(1.5, 10, 0.5, solidAt(9))).toBeNull();
  });

  test("a body inside a solid cell (a stair) or wading casts at its feet, never above them", () => {
    const onStair = place(0.5, 3.5, 0.5, world(0, ["0,3,0"]));
    expect(onStair.y).toBeCloseTo(3.5 + CONTACT_SHADOW_LIFT, 6);
    expect(onStair.opacity).toBeCloseTo(1, 6);
    // Feet below the surface the sampler reports (terrain at 5)
    const sunk = place(0, 4.6, 0, world(5));
    expect(sunk.y).toBeCloseTo(4.6 + CONTACT_SHADOW_LIFT, 6);
  });

  test("on a smooth slope the shadow tilts with the ground", () => {
    // Rising 0.5 per unit toward +x
    const shadow = place(2, 1, 0, world((x) => x * 0.5));
    expect(shadow.normal_x).toBeLessThan(0);
    expect(shadow.normal_y).toBeGreaterThan(0.8);
    expect(shadow.normal_z).toBeCloseTo(0, 6);
    expect(Math.hypot(shadow.normal_x, shadow.normal_y, shadow.normal_z)).toBeCloseTo(1, 6);
  });

  test("beside a cliff it lies flat rather than standing on edge", () => {
    // A wall four high just east of the body
    const shadow = place(0.9, 0, 0, world((x) => (x >= 1 ? 4 : 0)));
    expect([shadow.normal_x, shadow.normal_y, shadow.normal_z]).toEqual([-0, 1, -0]);
  });

  test("nothing sensible in, nothing out", () => {
    expect(place(Number.NaN, 0, 0, world(0)).visible).toBe(false);
    expect(place(0, 0, 0, world(0), 0).visible).toBe(false);
  });
});

describe("contact shadow strength", () => {
  test("is at its darkest when no real shadow grounds the characters", () => {
    for (const inputs of [
      { shadows_on: false, characters_cast: true, shadow_strength: 0.9 },
      { shadows_on: true, characters_cast: false, shadow_strength: 0.9 },
      { shadows_on: true, characters_cast: true, shadow_strength: 0 },
    ]) {
      expect(resolveContactShadowStrength(inputs)).toBeCloseTo(CONTACT_SHADOW_OPACITY, 6);
    }
  });

  test("holds back under a real shadow, but never goes away", () => {
    const under = resolveContactShadowStrength({ shadows_on: true, characters_cast: true, shadow_strength: 1 });
    const half = resolveContactShadowStrength({ shadows_on: true, characters_cast: true, shadow_strength: 0.5 });
    expect(under).toBeCloseTo(CONTACT_SHADOW_OPACITY * CONTACT_SHADOW_UNDER_REAL_SHADOW, 6);
    expect(half).toBeGreaterThan(under);
    expect(half).toBeLessThan(CONTACT_SHADOW_OPACITY);
    expect(
      resolveContactShadowStrength({ shadows_on: true, characters_cast: true, shadow_strength: Number.NaN }),
    ).toBeCloseTo(CONTACT_SHADOW_OPACITY, 6);
  });
});

describe("contact shadow bodies", () => {
  test("a body registers while mounted and eases its shadow in and out", () => {
    const before: number = contactShadowBodies().size;
    const { body, unregister } = registerContactShadowBody(new Object3D(), 0.4);
    expect(contactShadowBodies().size).toBe(before + 1);
    expect(body.strength).toBe(0);
    expect(advanceContactShadowStrength(body, CONTACT_SHADOW_EASE_SECONDS / 2)).toBeCloseTo(0.5, 6);
    expect(advanceContactShadowStrength(body, 10)).toBe(1);
    body.shown = false;
    expect(advanceContactShadowStrength(body, CONTACT_SHADOW_EASE_SECONDS / 4)).toBeCloseTo(0.75, 6);
    expect(advanceContactShadowStrength(body, 10)).toBe(0);
    // A frame that went backwards changes nothing
    expect(advanceContactShadowStrength(body, -1)).toBe(0);
    unregister();
    expect(contactShadowBodies().size).toBe(before);
  });

  test("a body hidden anywhere up the scene casts none", () => {
    const parent = new Object3D();
    const child = new Object3D();
    parent.add(child);
    expect(isShownInScene(child)).toBe(true);
    parent.visible = false;
    expect(isShownInScene(child)).toBe(false);
  });
});

describe("contact shadow radii", () => {
  test("a character's shadow is about as wide as the character", () => {
    const height: number = getCharacterStandingHeight(DefaultCharacterAppearance);
    const radius: number = characterContactShadowRadius(DefaultCharacterAppearance);
    expect(radius).toBeGreaterThan(height * 0.15);
    expect(radius).toBeLessThan(height * 0.35);
  });

  test("every mob type has a shadow, wider for the bigger ones", () => {
    for (const mob_type_id of mobTypeIds) {
      const radius: number = mobContactShadowRadius(mob_type_id);
      expect(radius).toBeGreaterThan(0.1);
      expect(radius).toBeLessThan(getMobTypeDefinition(mob_type_id).hit_radius);
    }
  });
});
