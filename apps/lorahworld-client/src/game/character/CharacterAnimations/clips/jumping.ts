import type { AnimationClipConfig } from "@/game/character";

// Full-body jump: crouch anticipation, launch with the arms thrown overhead,
// a mid-air knee tuck, then a landing crouch that recovers to neutral.
// During the crouches the legs' position tracks drop the hips together with
// the torso so the bent legs keep the feet planted near the ground.
const jumping: AnimationClipConfig<"jumping"> = {
  id: 'jumping',
  label: "Jumping",
  duration: 1.0,
  loop: true,
  // The arms fly up overhead: a raised carry arm would only over-extend it
  carriesHeldItem: false,
  keyframes: [
    {
      time: 0,
      transforms: {
        torso: { position: [0, 0, 0], rotation: [0, 0, 0] },
        head: { rotation: [0, 0, 0] },
        armLeft: { rotation: [0, 0, 0] },
        armRight: { rotation: [0, 0, 0] },
        lowerArmLeft: { rotation: [-0.1, 0, 0] },
        lowerArmRight: { rotation: [-0.1, 0, 0] },
        legLeft: { position: [0, 0, 0], rotation: [0, 0, 0] },
        legRight: { position: [0, 0, 0], rotation: [0, 0, 0] },
        lowerLegLeft: { rotation: [0.05, 0, 0] },
        lowerLegRight: { rotation: [0.05, 0, 0] }
      }
    },
    {
      // Crouch: wind up for the jump, arms swept back
      time: 0.15,
      transforms: {
        torso: { position: [0, -0.22, 0], rotation: [0.2, 0, 0] },
        head: { rotation: [-0.15, 0, 0] },
        armLeft: { rotation: [0.7, 0, 0.1] },
        armRight: { rotation: [0.7, 0, -0.1] },
        lowerArmLeft: { rotation: [-0.25, 0, 0] },
        lowerArmRight: { rotation: [-0.25, 0, 0] },
        legLeft: { position: [0, -0.22, 0], rotation: [-0.65, 0, 0] },
        legRight: { position: [0, -0.22, 0], rotation: [-0.65, 0, 0] },
        lowerLegLeft: { rotation: [1.0, 0, 0] },
        lowerLegRight: { rotation: [1.0, 0, 0] }
      }
    },
    {
      // Launch: full extension, arms thrown up overhead
      time: 0.3,
      transforms: {
        torso: { position: [0, 0.08, 0], rotation: [-0.04, 0, 0] },
        head: { rotation: [-0.06, 0, 0] },
        armLeft: { rotation: [-2.4, 0, 0.2] },
        armRight: { rotation: [-2.4, 0, -0.2] },
        lowerArmLeft: { rotation: [-0.15, 0, 0] },
        lowerArmRight: { rotation: [-0.15, 0, 0] },
        legLeft: { position: [0, 0, 0], rotation: [0.12, 0, 0] },
        legRight: { position: [0, 0, 0], rotation: [0.12, 0, 0] },
        lowerLegLeft: { rotation: [0.1, 0, 0] },
        lowerLegRight: { rotation: [0.1, 0, 0] }
      }
    },
    {
      // Mid-air tuck: knees up, arms drifting down for balance
      time: 0.55,
      transforms: {
        torso: { position: [0, 0.02, 0], rotation: [0.18, 0, 0] },
        head: { rotation: [-0.05, 0, 0] },
        armLeft: { rotation: [-1.6, 0, 0.15] },
        armRight: { rotation: [-1.6, 0, -0.15] },
        lowerArmLeft: { rotation: [-0.6, 0, 0] },
        lowerArmRight: { rotation: [-0.6, 0, 0] },
        legLeft: { position: [0, 0, 0], rotation: [-0.6, 0, 0] },
        legRight: { position: [0, 0, 0], rotation: [-0.6, 0, 0] },
        lowerLegLeft: { rotation: [1.15, 0, 0] },
        lowerLegRight: { rotation: [1.15, 0, 0] }
      }
    },
    {
      // Extend toward the ground to meet the landing
      time: 0.75,
      transforms: {
        torso: { position: [0, 0, 0], rotation: [0.06, 0, 0] },
        head: { rotation: [0, 0, 0] },
        armLeft: { rotation: [-0.9, 0, 0.15] },
        armRight: { rotation: [-0.9, 0, -0.15] },
        lowerArmLeft: { rotation: [-0.2, 0, 0] },
        lowerArmRight: { rotation: [-0.2, 0, 0] },
        legLeft: { position: [0, 0, 0], rotation: [-0.15, 0, 0] },
        legRight: { position: [0, 0, 0], rotation: [-0.15, 0, 0] },
        lowerLegLeft: { rotation: [0.25, 0, 0] },
        lowerLegRight: { rotation: [0.25, 0, 0] }
      }
    },
    {
      // Landing crouch: absorb the impact
      time: 0.85,
      transforms: {
        torso: { position: [0, -0.18, 0], rotation: [0.15, 0, 0] },
        head: { rotation: [-0.1, 0, 0] },
        armLeft: { rotation: [0.35, 0, 0.1] },
        armRight: { rotation: [0.35, 0, -0.1] },
        lowerArmLeft: { rotation: [-0.2, 0, 0] },
        lowerArmRight: { rotation: [-0.2, 0, 0] },
        legLeft: { position: [0, -0.18, 0], rotation: [-0.5, 0, 0] },
        legRight: { position: [0, -0.18, 0], rotation: [-0.5, 0, 0] },
        lowerLegLeft: { rotation: [0.85, 0, 0] },
        lowerLegRight: { rotation: [0.85, 0, 0] }
      }
    },
    {
      // Recover to neutral
      time: 1.0,
      transforms: {
        torso: { position: [0, 0, 0], rotation: [0, 0, 0] },
        head: { rotation: [0, 0, 0] },
        armLeft: { rotation: [0, 0, 0] },
        armRight: { rotation: [0, 0, 0] },
        lowerArmLeft: { rotation: [-0.1, 0, 0] },
        lowerArmRight: { rotation: [-0.1, 0, 0] },
        legLeft: { position: [0, 0, 0], rotation: [0, 0, 0] },
        legRight: { position: [0, 0, 0], rotation: [0, 0, 0] },
        lowerLegLeft: { rotation: [0.05, 0, 0] },
        lowerLegRight: { rotation: [0.05, 0, 0] }
      }
    }
  ]
}
export default jumping;
