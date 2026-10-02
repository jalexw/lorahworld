import type { RigProportions } from "../RigProportions";

/**
 * The original Lorahworld build, drawn cute: a big round head close on
 * softly sloping shoulders, a short, soft body and chubby limbs, about 2.85
 * units tall. Its shoulders and arms — and how far the eyes sit above the
 * shoulders — are the ones the bow clips were solved against, so the head
 * is sized round them: the room it takes comes from the torso and legs,
 * and the neck stays short by sloping the shoulders up to it.
 */
export const CLASSIC_RIG: RigProportions = {
  id: "classic",
  label: "Classic",
  description: "The original build: a big round head, a broad shoulder line and chubby limbs.",
  joints: {
    footDistanceFromCenter: 0.22,
    ankleHeightAboveGround: 0.2,
    shinLength: 0.31,
    femurLength: 0.31,
    torsoLength: 0.812,
    shoulderDistanceBelowTorsoTop: 0.236,
    shoulderDistanceFromCenter: { male: 0.5, female: 0.42 },
    armLength: 0.42,
    forearmLength: 0.4,
    tPoseShoulderAngleDegrees: 70,
    headJointAboveTorsoTop: 0.534,
  },
  head: { scale: 0.98, radius: 0.7, eyeHeightAboveCenter: 0.02 },
  neck: { radius: { male: 0.21, female: 0.19 } },
  torso: {
    profile: {
      male: { hips: 0.41, waist: 0.4, chest: 0.44, depth: 0.78, bust: 0 },
      female: { hips: 0.42, waist: 0.35, chest: 0.38, depth: 0.78, bust: 0.035 },
    },
  },
  arms: {
    shoulderSphereRadius: { male: 0.15, female: 0.13 },
    upperArm: {
      male: { top: 0.15, bottom: 0.13 },
      female: { top: 0.13, bottom: 0.115 },
    },
    forearm: { top: 0.125, bottom: 0.11 },
    elbowSphereRadius: 0.12,
    handSphereRadius: 0.16,
  },
  legs: {
    hipSphereRadius: 0.18,
    kneeSphereRadius: 0.16,
    thigh: { top: 0.2, bottom: 0.165 },
    shin: { top: 0.16, bottom: 0.14 },
    shoeLength: 0.5,
    shoeWidth: 0.34,
  },
};

export default CLASSIC_RIG;
