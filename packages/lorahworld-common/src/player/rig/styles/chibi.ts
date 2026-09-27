import type { RigProportions } from "../RigProportions";

/**
 * A chibi build: a head about a third of the standing height, a short
 * rounded torso, stubby arms and legs, and small sloping shoulders. The
 * whole rig stands a little under the classic one, so a chibi character
 * looks up at a classic one of the same height setting.
 */
export const CHIBI_RIG: RigProportions = {
  id: "chibi",
  label: "Chibi",
  description:
    "A big-headed, stubby-limbed build with small shoulders — the cute one.",
  joints: {
    footDistanceFromCenter: 0.26,
    ankleHeightAboveGround: 0.16,
    shinLength: 0.22,
    femurLength: 0.22,
    torsoLength: 0.8,
    shoulderDistanceBelowTorsoTop: 0.16,
    shoulderDistanceFromCenter: { male: 0.36, female: 0.32 },
    armLength: 0.3,
    forearmLength: 0.28,
    tPoseShoulderAngleDegrees: 72,
    headJointAboveTorsoTop: 0.55,
  },
  head: { scale: 1.45, radius: 0.7, eyeHeightAboveCenter: 0.1 },
  torso: {
    radii: {
      male: { pelvis: 0.42, waistBottom: 0.4, waistTop: 0.36, chestTop: 0.4 },
      female: {
        pelvis: 0.43,
        waistBottom: 0.37,
        waistTop: 0.31,
        chestTop: 0.36,
      },
    },
  },
  arms: {
    shoulderSphereRadius: { male: 0.14, female: 0.13 },
    upperArm: {
      male: { top: 0.13, bottom: 0.12 },
      female: { top: 0.12, bottom: 0.11 },
    },
    forearm: { top: 0.115, bottom: 0.105 },
    elbowSphereRadius: 0.115,
    handSphereRadius: 0.14,
  },
  legs: {
    hipSphereRadius: 0.19,
    kneeSphereRadius: 0.16,
    thigh: { top: 0.18, bottom: 0.16 },
    shin: { top: 0.155, bottom: 0.135 },
    shoeLength: 0.42,
    shoeWidth: 0.36,
  },
};

export default CHIBI_RIG;
