import type { RigProportions } from "../RigProportions";

/**
 * A gentle step toward cute: the classic rig with the shoulders brought in
 * and slimmed, a slightly bigger head, and the limbs and torso a touch
 * shorter. Reads as the same character, just softer — for players who find
 * the classic shoulders too big but do not want a full chibi.
 */
export const PETITE_RIG: RigProportions = {
  id: "petite",
  label: "Petite",
  description:
    "The classic build softened: narrower, slimmer shoulders, a slightly bigger head and shorter limbs.",
  joints: {
    footDistanceFromCenter: 0.27,
    ankleHeightAboveGround: 0.18,
    shinLength: 0.28,
    femurLength: 0.28,
    torsoLength: 1.05,
    shoulderDistanceBelowTorsoTop: 0.22,
    shoulderDistanceFromCenter: { male: 0.42, female: 0.37 },
    armLength: 0.4,
    forearmLength: 0.38,
    tPoseShoulderAngleDegrees: 70,
    headJointAboveTorsoTop: 0.28,
  },
  head: { scale: 1.15, radius: 0.7, eyeHeightAboveCenter: 0.1 },
  torso: {
    radii: {
      male: { pelvis: 0.45, waistBottom: 0.42, waistTop: 0.37, chestTop: 0.45 },
      female: {
        pelvis: 0.46,
        waistBottom: 0.38,
        waistTop: 0.3,
        chestTop: 0.39,
      },
    },
  },
  arms: {
    shoulderSphereRadius: { male: 0.17, female: 0.15 },
    upperArm: {
      male: { top: 0.14, bottom: 0.12 },
      female: { top: 0.125, bottom: 0.11 },
    },
    forearm: { top: 0.115, bottom: 0.1 },
    elbowSphereRadius: 0.12,
    handSphereRadius: 0.14,
  },
  legs: {
    hipSphereRadius: 0.2,
    kneeSphereRadius: 0.155,
    thigh: { top: 0.18, bottom: 0.155 },
    shin: { top: 0.15, bottom: 0.125 },
    shoeLength: 0.46,
    shoeWidth: 0.36,
  },
};

export default PETITE_RIG;
