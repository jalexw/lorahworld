import type { RigProportions } from "../RigProportions";

/**
 * A chibi build: a big head, a little under half the standing height, on a
 * short, rounded body with stubby arms and legs and small sloping
 * shoulders. The whole rig stands a little under the classic one.
 */
export const CHIBI_RIG: RigProportions = {
  id: "chibi",
  label: "Chibi",
  description:
    "A big-headed, stubby-limbed build with small shoulders — the cute one.",
  joints: {
    footDistanceFromCenter: 0.17,
    ankleHeightAboveGround: 0.15,
    shinLength: 0.24,
    femurLength: 0.24,
    torsoLength: 0.62,
    shoulderDistanceBelowTorsoTop: 0.14,
    shoulderDistanceFromCenter: { male: 0.34, female: 0.3 },
    armLength: 0.29,
    forearmLength: 0.27,
    tPoseShoulderAngleDegrees: 74,
    headJointAboveTorsoTop: 0.69,
  },
  head: { scale: 1.3, radius: 0.7, eyeHeightAboveCenter: 0.1 },
  neck: { radius: { male: 0.16, female: 0.14 } },
  torso: {
    profile: {
      male: { hips: 0.33, waist: 0.32, chest: 0.34, depth: 0.7, bust: 0 },
      female: { hips: 0.34, waist: 0.27, chest: 0.3, depth: 0.72, bust: 0.04 },
    },
  },
  arms: {
    shoulderSphereRadius: { male: 0.12, female: 0.108 },
    upperArm: {
      male: { top: 0.115, bottom: 0.1 },
      female: { top: 0.105, bottom: 0.092 },
    },
    forearm: { top: 0.098, bottom: 0.082 },
    elbowSphereRadius: 0.092,
    handSphereRadius: 0.12,
  },
  legs: {
    hipSphereRadius: 0.15,
    kneeSphereRadius: 0.125,
    thigh: { top: 0.17, bottom: 0.13 },
    shin: { top: 0.125, bottom: 0.1 },
    shoeLength: 0.36,
    shoeWidth: 0.26,
  },
};

export default CHIBI_RIG;
