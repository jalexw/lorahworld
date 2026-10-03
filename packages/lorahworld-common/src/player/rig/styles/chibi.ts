import type { RigProportions } from "../RigProportions";

/**
 * A chibi build: a huge round head, over half the standing height, on
 * a short, round little body with stubby arms and legs and small sloping
 * shoulders — the toy-like look of a village of cartoon animals. The whole
 * rig stands a little under the classic one.
 */
export const CHIBI_RIG: RigProportions = {
  id: "chibi",
  label: "Chibi",
  description:
    "A big-headed, stubby-limbed build with a round little body — the cutest one.",
  joints: {
    footDistanceFromCenter: 0.17,
    ankleHeightAboveGround: 0.15,
    shinLength: 0.225,
    femurLength: 0.225,
    torsoLength: 0.61,
    shoulderDistanceBelowTorsoTop: 0.19,
    shoulderDistanceFromCenter: { male: 0.34, female: 0.3 },
    armLength: 0.29,
    forearmLength: 0.27,
    tPoseShoulderAngleDegrees: 74,
    headJointAboveTorsoTop: 0.66,
  },
  head: { scale: 1.28, radius: 0.7, eyeHeightAboveCenter: 0.02 },
  neck: { radius: { male: 0.165, female: 0.155 } },
  torso: {
    profile: {
      male: {
        hips: 0.34,
        waist: 0.36,
        chest: 0.4,
        depth: 0.78,
        bust: 0,
        shoulderWidth: 1,
        shoulderSquareness: 0.88,
        seat: 1.1,
        waistband: 0.16,
        crotch: 0.5,
      },
      female: {
        hips: 0.34,
        waist: 0.31,
        chest: 0.31,
        depth: 0.85,
        bust: 0.02,
        shoulderWidth: 0.92,
        shoulderSquareness: 0.78,
        seat: 1.3,
        waistband: 0.3,
        crotch: 0.8,
      },
    },
  },
  arms: {
    shoulderSphereRadius: { male: 0.145, female: 0.105 },
    upperArm: {
      male: { top: 0.13, bottom: 0.115 },
      female: { top: 0.11, bottom: 0.1 },
    },
    deltoid: { male: 0.04, female: 0 },
    forearm: { top: 0.105, bottom: 0.095 },
    elbowSphereRadius: 0.1,
    handSphereRadius: 0.14,
  },
  legs: {
    hipSphereRadius: 0.16,
    kneeSphereRadius: 0.14,
    thigh: { top: 0.18, bottom: 0.16 },
    shin: { top: 0.15, bottom: 0.135 },
    shoeLength: 0.4,
    shoeWidth: 0.3,
  },
};

export default CHIBI_RIG;
