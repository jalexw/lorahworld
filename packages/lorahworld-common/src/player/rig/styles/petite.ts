import type { RigProportions } from "../RigProportions";

/**
 * A gentler, smaller build than the classic: slimmer, with narrower
 * shoulders, a shorter body and a bigger head (nearly half its height).
 * Reads as the same character, just softer — for players who find the
 * classic shoulders too big but do not want a full chibi.
 */
export const PETITE_RIG: RigProportions = {
  id: "petite",
  label: "Petite",
  description:
    "The classic build softened: narrower, slimmer shoulders, a bigger head and shorter limbs.",
  joints: {
    footDistanceFromCenter: 0.19,
    ankleHeightAboveGround: 0.17,
    shinLength: 0.28,
    femurLength: 0.28,
    torsoLength: 0.76,
    shoulderDistanceBelowTorsoTop: 0.212,
    shoulderDistanceFromCenter: { male: 0.4, female: 0.34 },
    armLength: 0.37,
    forearmLength: 0.35,
    tPoseShoulderAngleDegrees: 72,
    headJointAboveTorsoTop: 0.557,
  },
  head: { scale: 1.07, radius: 0.7, eyeHeightAboveCenter: 0.02 },
  neck: { radius: { male: 0.175, female: 0.16 } },
  torso: {
    profile: {
      male: {
        hips: 0.36,
        waist: 0.39,
        chest: 0.46,
        depth: 0.72,
        bust: 0,
        shoulderWidth: 1,
        shoulderSquareness: 0.9,
        seat: 1.1,
        waistband: 0.16,
        crotch: 0.5,
      },
      female: {
        hips: 0.37,
        waist: 0.3,
        chest: 0.33,
        depth: 0.78,
        bust: 0.03,
        shoulderWidth: 0.92,
        shoulderSquareness: 0.78,
        seat: 1.3,
        waistband: 0.3,
        crotch: 0.8,
      },
    },
  },
  arms: {
    shoulderSphereRadius: { male: 0.165, female: 0.115 },
    upperArm: {
      male: { top: 0.14, bottom: 0.12 },
      female: { top: 0.115, bottom: 0.1 },
    },
    deltoid: { male: 0.046, female: 0 },
    forearm: { top: 0.11, bottom: 0.095 },
    elbowSphereRadius: 0.105,
    handSphereRadius: 0.145,
  },
  legs: {
    hipSphereRadius: 0.165,
    kneeSphereRadius: 0.14,
    thigh: { top: 0.18, bottom: 0.15 },
    shin: { top: 0.145, bottom: 0.125 },
    shoeLength: 0.44,
    shoeWidth: 0.3,
  },
};

export default PETITE_RIG;
