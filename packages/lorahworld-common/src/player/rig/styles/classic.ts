import type { RigProportions } from "../RigProportions";

/**
 * The original Lorahworld rig: a broad-shouldered, long-limbed build about
 * 2.9 units tall (head joint at 2.2, head sphere radius 0.7). Every number
 * here is what the rig was hard-coded with before proportions became data,
 * so a character without a rig style is drawn exactly as before.
 */
export const CLASSIC_RIG: RigProportions = {
  id: "classic",
  label: "Classic",
  description: "The original build: long limbs and a broad shoulder line.",
  joints: {
    footDistanceFromCenter: 0.3,
    ankleHeightAboveGround: 0.2,
    shinLength: 0.3,
    femurLength: 0.3,
    torsoLength: 1.2,
    shoulderDistanceBelowTorsoTop: 0.265,
    shoulderDistanceFromCenter: { male: 0.52, female: 0.44 },
    armLength: 0.47,
    forearmLength: 0.45,
    tPoseShoulderAngleDegrees: 65,
    headJointAboveTorsoTop: 0.2,
  },
  head: { scale: 1, radius: 0.7, eyeHeightAboveCenter: 0.1 },
  torso: {
    radii: {
      male: { pelvis: 0.5, waistBottom: 0.48, waistTop: 0.42, chestTop: 0.56 },
      female: {
        pelvis: 0.52,
        waistBottom: 0.42,
        waistTop: 0.32,
        chestTop: 0.46,
      },
    },
  },
  arms: {
    shoulderSphereRadius: { male: 0.24, female: 0.185 },
    upperArm: {
      male: { top: 0.16, bottom: 0.13 },
      female: { top: 0.135, bottom: 0.115 },
    },
    forearm: { top: 0.12, bottom: 0.1 },
    elbowSphereRadius: 0.13,
    handSphereRadius: 0.15,
  },
  legs: {
    hipSphereRadius: 0.21,
    kneeSphereRadius: 0.16,
    thigh: { top: 0.19, bottom: 0.16 },
    shin: { top: 0.15, bottom: 0.12 },
    shoeLength: 0.5,
    shoeWidth: 0.38,
  },
};

export default CLASSIC_RIG;
