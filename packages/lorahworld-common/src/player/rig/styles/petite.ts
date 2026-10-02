import type { RigProportions } from "../RigProportions";

/**
 * A gentler, smaller build than the classic: slimmer, with narrower
 * shoulders, a shorter body and a slightly bigger head on a slender neck.
 * Reads as the same character, just softer — for players who find the
 * classic shoulders too big but do not want a full chibi.
 */
export const PETITE_RIG: RigProportions = {
  id: "petite",
  label: "Petite",
  description:
    "The classic build softened: narrower, slimmer shoulders, a slightly bigger head and shorter limbs.",
  joints: {
    footDistanceFromCenter: 0.19,
    ankleHeightAboveGround: 0.17,
    shinLength: 0.33,
    femurLength: 0.33,
    torsoLength: 0.78,
    shoulderDistanceBelowTorsoTop: 0.17,
    shoulderDistanceFromCenter: { male: 0.4, female: 0.34 },
    armLength: 0.37,
    forearmLength: 0.35,
    tPoseShoulderAngleDegrees: 72,
    headJointAboveTorsoTop: 0.52,
  },
  head: { scale: 1, radius: 0.7, eyeHeightAboveCenter: 0.1 },
  neck: { radius: { male: 0.17, female: 0.145 } },
  torso: {
    profile: {
      male: { hips: 0.35, waist: 0.33, chest: 0.39, depth: 0.64, bust: 0 },
      female: { hips: 0.37, waist: 0.26, chest: 0.33, depth: 0.66, bust: 0.065 },
    },
  },
  arms: {
    shoulderSphereRadius: { male: 0.135, female: 0.118 },
    upperArm: {
      male: { top: 0.125, bottom: 0.1 },
      female: { top: 0.11, bottom: 0.09 },
    },
    forearm: { top: 0.1, bottom: 0.075 },
    elbowSphereRadius: 0.095,
    handSphereRadius: 0.115,
  },
  legs: {
    hipSphereRadius: 0.16,
    kneeSphereRadius: 0.12,
    thigh: { top: 0.17, bottom: 0.115 },
    shin: { top: 0.118, bottom: 0.085 },
    shoeLength: 0.42,
    shoeWidth: 0.26,
  },
};

export default PETITE_RIG;
