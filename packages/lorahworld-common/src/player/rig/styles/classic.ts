import type { RigProportions } from "../RigProportions";

/**
 * The original Lorahworld build, broad-shouldered and long-limbed, about
 * 2.9 units tall. The head stands on a short neck above the shoulders (its
 * joint 0.5 above the top of the torso) so the face down to the chin shows,
 * and is drawn a little smaller than the head space's own size; the head's
 * top and the eyes sit where they always have, near 2.9 and 2.35.
 */
export const CLASSIC_RIG: RigProportions = {
  id: "classic",
  label: "Classic",
  description: "The original build: long limbs and a broad shoulder line.",
  joints: {
    footDistanceFromCenter: 0.22,
    ankleHeightAboveGround: 0.2,
    shinLength: 0.36,
    femurLength: 0.36,
    torsoLength: 0.85,
    shoulderDistanceBelowTorsoTop: 0.2,
    shoulderDistanceFromCenter: { male: 0.5, female: 0.42 },
    armLength: 0.42,
    forearmLength: 0.4,
    tPoseShoulderAngleDegrees: 70,
    headJointAboveTorsoTop: 0.5,
  },
  head: { scale: 0.9, radius: 0.7, eyeHeightAboveCenter: 0.1 },
  neck: { radius: { male: 0.19, female: 0.16 } },
  torso: {
    profile: {
      male: { hips: 0.4, waist: 0.39, chest: 0.47, depth: 0.62, bust: 0 },
      female: { hips: 0.43, waist: 0.31, chest: 0.39, depth: 0.64, bust: 0.07 },
    },
  },
  arms: {
    shoulderSphereRadius: { male: 0.16, female: 0.135 },
    upperArm: {
      male: { top: 0.15, bottom: 0.115 },
      female: { top: 0.125, bottom: 0.1 },
    },
    forearm: { top: 0.115, bottom: 0.085 },
    elbowSphereRadius: 0.11,
    handSphereRadius: 0.13,
  },
  legs: {
    hipSphereRadius: 0.17,
    kneeSphereRadius: 0.14,
    thigh: { top: 0.18, bottom: 0.13 },
    shin: { top: 0.135, bottom: 0.1 },
    shoeLength: 0.48,
    shoeWidth: 0.3,
  },
};

export default CLASSIC_RIG;
