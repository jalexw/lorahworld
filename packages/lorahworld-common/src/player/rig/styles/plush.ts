import type { RigProportions } from "../RigProportions";

/**
 * The plush build: the chibi taken as far as the rig goes — a head nearly
 * half the standing height on a squat, rounded body with tiny arms and legs,
 * like a stuffed toy of the character.
 */
export const PLUSH_RIG: RigProportions = {
  id: "plush",
  label: "Plush",
  description:
    "An extra-chibi toy build: a huge head on a squat, round body with tiny limbs.",
  joints: {
    footDistanceFromCenter: 0.25,
    ankleHeightAboveGround: 0.14,
    shinLength: 0.16,
    femurLength: 0.16,
    torsoLength: 0.62,
    shoulderDistanceBelowTorsoTop: 0.12,
    shoulderDistanceFromCenter: { male: 0.32, female: 0.3 },
    armLength: 0.22,
    forearmLength: 0.2,
    tPoseShoulderAngleDegrees: 74,
    headJointAboveTorsoTop: 0.75,
  },
  head: { scale: 1.75, radius: 0.7, eyeHeightAboveCenter: 0.1 },
  torso: {
    radii: {
      male: { pelvis: 0.4, waistBottom: 0.4, waistTop: 0.37, chestTop: 0.38 },
      female: {
        pelvis: 0.41,
        waistBottom: 0.38,
        waistTop: 0.33,
        chestTop: 0.35,
      },
    },
  },
  arms: {
    shoulderSphereRadius: { male: 0.13, female: 0.12 },
    upperArm: {
      male: { top: 0.125, bottom: 0.115 },
      female: { top: 0.115, bottom: 0.105 },
    },
    forearm: { top: 0.11, bottom: 0.1 },
    elbowSphereRadius: 0.11,
    handSphereRadius: 0.135,
  },
  legs: {
    hipSphereRadius: 0.19,
    kneeSphereRadius: 0.16,
    thigh: { top: 0.18, bottom: 0.165 },
    shin: { top: 0.16, bottom: 0.14 },
    shoeLength: 0.4,
    shoeWidth: 0.36,
  },
};

export default PLUSH_RIG;
