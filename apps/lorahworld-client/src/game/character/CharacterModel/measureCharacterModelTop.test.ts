import { describe, expect, test } from "bun:test";
import { Group, Mesh, SphereGeometry } from "three";
import { CHARACTER_RIG_NAME } from "./character-rig-name";
import { measureCharacterModelTopY } from "./measureCharacterModelTop";

/**
 * A stand-in for a character model: a root group carrying a height-scaled
 * rig group (named like CharacterModel names it) with a head sphere at the
 * classic rig's head joint.
 */
function modelWithHeadAt(
  headJointY: number,
  headRadius: number,
  heightScale: number,
): Group {
  const model = new Group();
  const rig = new Group();
  rig.name = CHARACTER_RIG_NAME;
  rig.scale.setScalar(heightScale);
  const head = new Mesh(new SphereGeometry(headRadius, 8, 8));
  head.position.y = headJointY;
  rig.add(head);
  model.add(rig);
  return model;
}

describe("measureCharacterModelTopY", () => {
  test("reports the top of the rig's geometry above the model's feet", () => {
    const model = modelWithHeadAt(2.2, 0.7, 1);
    expect(measureCharacterModelTopY(model)).toBeCloseTo(2.9);
  });

  test("the measurement rides the rig's height scale", () => {
    for (const heightScale of [0.8, 1.2]) {
      const model = modelWithHeadAt(2.2, 0.7, heightScale);
      expect(measureCharacterModelTopY(model)).toBeCloseTo(2.9 * heightScale);
    }
  });

  test("is unaffected by where the model stands or which way it faces", () => {
    const model = modelWithHeadAt(2.2, 0.7, 1);
    model.position.set(12, 3.5, -40);
    model.rotation.y = 1.2;
    expect(measureCharacterModelTopY(model)).toBeCloseTo(2.9);
  });

  test("ignores nodes carried outside the rig (e.g. an overhead bar)", () => {
    const model = modelWithHeadAt(2.2, 0.7, 1);
    const overheadBar = new Mesh(new SphereGeometry(0.1, 8, 8));
    overheadBar.position.y = 10;
    model.add(overheadBar);
    expect(measureCharacterModelTopY(model)).toBeCloseTo(2.9);
  });

  test("returns null without a named rig or without geometry", () => {
    expect(measureCharacterModelTopY(new Group())).toBeNull();

    const model = new Group();
    const emptyRig = new Group();
    emptyRig.name = CHARACTER_RIG_NAME;
    model.add(emptyRig);
    expect(measureCharacterModelTopY(model)).toBeNull();
  });
});
