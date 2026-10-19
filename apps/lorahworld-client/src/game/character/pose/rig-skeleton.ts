// rig-skeleton.ts
//
// A bare three.js mirror of the character rig's joint hierarchy — the same
// named groups the animation clips target, laid out from a
// `PlayerModelShape` exactly as `CharacterModel`, `Arm`, `Leg` and `Head`
// lay them out (sockets at the joints, the weapon arm's carry groups, the
// held item's tilt at the hand) — but with no meshes. An `AnimationMixer`
// binds to it like it binds to the real rig, so a clip can be sampled at
// any time and the joints and the held item read back in the rig's space:
// how the animation tests check that a pose keeps a weapon out of its
// bearer's body. Rig units (the classic rig's), before the height scale.

import { Object3D, Vector3 } from "three";
import type { IPlayerModelShape } from "@lorahworld/common/player";
import BodyParts from "@/game/character/CharacterModel/CharacterBodyPartEnum";

export interface IRigSkeleton {
  /** The rig's origin, on the ground under the hips. */
  readonly root: Object3D;
  readonly body: Object3D;
  readonly torso: Object3D;
  readonly head: Object3D;
  readonly armLeft: Object3D;
  readonly armRight: Object3D;
  readonly lowerArmLeft: Object3D;
  readonly lowerArmRight: Object3D;
  readonly handRight: Object3D;
  readonly legLeft: Object3D;
  readonly legRight: Object3D;
  readonly lowerLegLeft: Object3D;
  readonly lowerLegRight: Object3D;
  /** The weapon arm's carry groups (see `heldItemCarryPose`). */
  readonly carryShoulder: Object3D;
  readonly carryElbow: Object3D;
  readonly carryItem: Object3D;
  /** The held item's own frame: grip at the origin, its length up +Y. */
  readonly item: Object3D;
  /** Where each joint's sphere is drawn (the hands at the end of the forearms). */
  readonly joints: {
    readonly shoulderLeft: Object3D;
    readonly shoulderRight: Object3D;
    readonly elbowLeft: Object3D;
    readonly elbowRight: Object3D;
    readonly handLeft: Object3D;
    readonly handRight: Object3D;
    readonly hipLeft: Object3D;
    readonly hipRight: Object3D;
    readonly kneeLeft: Object3D;
    readonly kneeRight: Object3D;
    readonly ankleLeft: Object3D;
    readonly ankleRight: Object3D;
  };
}

function child(parent: Object3D, name: string = "", position?: Vector3): Object3D {
  const node = new Object3D();
  node.name = name;
  if (position) {
    node.position.copy(position);
  }
  parent.add(node);
  return node;
}

function offset(
  to: { x: number; y: number; z: number },
  from: { x: number; y: number; z: number },
): Vector3 {
  return new Vector3(to.x - from.x, to.y - from.y, to.z - from.z);
}

/** One arm: socket at the shoulder, the named groups, the hand at the end. */
function createArm(
  torso: Object3D,
  shape: IPlayerModelShape,
  side: "Left" | "Right",
) {
  const shoulder = side === "Left" ? shape.shoulderLeft : shape.shoulderRight;
  const elbow = side === "Left" ? shape.elbowLeft : shape.elbowRight;
  const hand = side === "Left" ? shape.handLeft : shape.handRight;
  const socket = child(torso, "", offset(shoulder, shape.torsoBottom));
  const carryShoulder = child(socket);
  const arm = child(carryShoulder, side === "Left" ? BodyParts.armLeft : BodyParts.armRight);
  const elbowSocket = child(arm, "", offset(elbow, shoulder));
  const carryElbow = child(elbowSocket);
  const lowerArm = child(
    carryElbow,
    side === "Left" ? BodyParts.lowerArmLeft : BodyParts.lowerArmRight,
  );
  const handJoint = child(lowerArm, "", offset(hand, elbow));
  const wrist = child(handJoint, side === "Left" ? BodyParts.handLeft : BodyParts.handRight);
  return { socket, carryShoulder, arm, elbowSocket, carryElbow, lowerArm, handJoint, wrist };
}

/** One leg: socket at the hip, the knee and the ankle below it. */
function createLeg(body: Object3D, shape: IPlayerModelShape, side: "Left" | "Right") {
  const hip = side === "Left" ? shape.hipLeft : shape.hipRight;
  const knee = side === "Left" ? shape.kneeLeft : shape.kneeRight;
  const ankle = side === "Left" ? shape.ankleLeft : shape.ankleRight;
  const socket = child(body, "", new Vector3(hip.x, hip.y, hip.z));
  const leg = child(socket, side === "Left" ? BodyParts.legLeft : BodyParts.legRight);
  const kneeJoint = child(leg, "", offset(knee, hip));
  const lowerLeg = child(
    kneeJoint,
    side === "Left" ? BodyParts.lowerLegLeft : BodyParts.lowerLegRight,
  );
  const ankleJoint = child(lowerLeg, "", offset(ankle, knee));
  // The shoe the crouch clips tilt (where it is drawn does not matter here)
  child(ankleJoint, side === "Left" ? BodyParts.footLeft : BodyParts.footRight);
  return { socket, leg, kneeJoint, lowerLeg, ankleJoint };
}

/**
 * The rig's joints for a shape, holding an item of the given forward tilt
 * (`HeldItemGrip.forward_tilt_radians`) in the right hand.
 */
export function createRigSkeleton(
  shape: IPlayerModelShape,
  itemForwardTiltRadians: number = 0,
): IRigSkeleton {
  const root = new Object3D();
  const body = child(root, BodyParts.body);
  const torsoSocket = child(
    body,
    "",
    new Vector3(shape.torsoBottom.x, shape.torsoBottom.y, shape.torsoBottom.z),
  );
  const torso = child(torsoSocket, BodyParts.torso);
  const headSocket = child(torso, "", offset(shape.head, shape.torsoBottom));
  const head = child(headSocket, BodyParts.head);
  const left = createArm(torso, shape, "Left");
  const right = createArm(torso, shape, "Right");
  const carryItem = child(right.wrist);
  const item = child(carryItem);
  item.rotation.x = itemForwardTiltRadians;
  const legLeft = createLeg(body, shape, "Left");
  const legRight = createLeg(body, shape, "Right");
  root.updateMatrixWorld(true);
  return {
    root,
    body,
    torso,
    head,
    armLeft: left.arm,
    armRight: right.arm,
    lowerArmLeft: left.lowerArm,
    lowerArmRight: right.lowerArm,
    handRight: right.wrist,
    legLeft: legLeft.leg,
    legRight: legRight.leg,
    lowerLegLeft: legLeft.lowerLeg,
    lowerLegRight: legRight.lowerLeg,
    carryShoulder: right.carryShoulder,
    carryElbow: right.carryElbow,
    carryItem,
    item,
    joints: {
      shoulderLeft: left.socket,
      shoulderRight: right.socket,
      elbowLeft: left.elbowSocket,
      elbowRight: right.elbowSocket,
      handLeft: left.handJoint,
      handRight: right.handJoint,
      hipLeft: legLeft.socket,
      hipRight: legRight.socket,
      kneeLeft: legLeft.kneeJoint,
      kneeRight: legRight.kneeJoint,
      ankleLeft: legLeft.ankleJoint,
      ankleRight: legRight.ankleJoint,
    },
  };
}

/** A node's origin in the rig's space (call `root.updateMatrixWorld` first). */
export function rigPositionOf(node: Object3D, local?: Vector3): Vector3 {
  return node.localToWorld(local ? local.clone() : new Vector3());
}
