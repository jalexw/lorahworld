import { describe, expect, test } from "bun:test";
import { Group } from "three";
import BodyParts from "./CharacterBodyPartEnum";
import { CHARACTER_RIG_NAME } from "./character-rig-name";
import {
  createSkirtLegPose,
  findSkirtRig,
  isSameSkirtLegPose,
  readSkirtLegPose,
} from "./skirt-rig";

function named(name: string): Group {
  const group = new Group();
  group.name = name;
  return group;
}

/** The rig's shape as `CharacterModel` builds it, with a skirt in the torso. */
function buildRig(): { skirt: Group; torso: Group; legLeft: Group; lowerLegRight: Group } {
  const rig = named(CHARACTER_RIG_NAME);
  const torsoSocket = new Group();
  const torso = named(BodyParts.torso);
  const skirt = new Group();
  rig.add(torsoSocket);
  torsoSocket.add(torso);
  torso.add(skirt);
  const legs: Record<string, Group> = {};
  for (const [leg, lower] of [
    [BodyParts.legLeft, BodyParts.lowerLegLeft],
    [BodyParts.legRight, BodyParts.lowerLegRight],
  ] as const) {
    const socket = new Group();
    legs[leg] = named(leg);
    legs[lower] = named(lower);
    rig.add(socket);
    socket.add(legs[leg]!);
    legs[leg]!.add(legs[lower]!);
  }
  return { skirt, torso, legLeft: legs.legLeft!, lowerLegRight: legs.lowerLegRight! };
}

describe("the skirt's rig", () => {
  test("a skirt inside a rig's torso finds the legs; one outside a rig finds nothing", () => {
    const { skirt } = buildRig();
    expect(findSkirtRig(skirt)).not.toBeNull();
    expect(findSkirtRig(new Group())).toBeNull();
  });

  test("the legs' swing is read relative to the torso's lean", () => {
    const { skirt, torso, legLeft, lowerLegRight } = buildRig();
    torso.rotation.x = 0.2;
    legLeft.rotation.x = -0.5;
    lowerLegRight.rotation.x = 0.4;
    const pose = createSkirtLegPose();
    readSkirtLegPose(findSkirtRig(skirt)!, pose);
    expect(pose.left.thigh).toBeCloseTo(-0.7, 9);
    expect(pose.right.thigh).toBeCloseTo(-0.2, 9);
    expect(pose.right.knee).toBeCloseTo(0.4, 9);
    expect(isSameSkirtLegPose(pose, createSkirtLegPose())).toBeFalse();
    expect(isSameSkirtLegPose(createSkirtLegPose(), createSkirtLegPose())).toBeTrue();
  });
});
