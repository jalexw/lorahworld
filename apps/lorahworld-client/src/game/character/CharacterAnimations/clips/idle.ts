import type { AnimationClipConfig } from "@/game/character";

// Subtle breathing cycle. Every animated part is keyed (even the ones that
// barely move) so cross-fades from walking/jumping blend back to this rest
// pose instead of snapping.
const idle: AnimationClipConfig<"idle"> = {
  id: 'idle',
  label: "Idle",
  duration: 4.0,
  loop: true,
  keyframes: [
    {
      // Exhaled: arms relaxed at the sides, elbows slightly bent
      time: 0,
      transforms: {
        torso: { position: [0, 0, 0], rotation: [0.02, 0, 0] },
        head: { rotation: [0, 0, 0] },
        armLeft: { rotation: [0.05, 0, 0.02] },
        armRight: { rotation: [0.05, 0, -0.02] },
        lowerArmLeft: { rotation: [-0.12, 0, 0] },
        lowerArmRight: { rotation: [-0.12, 0, 0] },
        legLeft: { rotation: [0, 0, 0] },
        legRight: { rotation: [0, 0, 0] },
        lowerLegLeft: { rotation: [0.03, 0, 0] },
        lowerLegRight: { rotation: [0.03, 0, 0] }
      }
    },
    {
      // Inhaled: chest rises, shoulders lift a touch
      time: 2.0,
      transforms: {
        torso: { position: [0, 0.03, 0], rotation: [0.035, 0, 0] },
        head: { rotation: [-0.02, 0.03, 0] },
        armLeft: { rotation: [0.02, 0, 0.05] },
        armRight: { rotation: [0.02, 0, -0.05] },
        lowerArmLeft: { rotation: [-0.15, 0, 0] },
        lowerArmRight: { rotation: [-0.15, 0, 0] },
        legLeft: { rotation: [0, 0, 0] },
        legRight: { rotation: [0, 0, 0] },
        lowerLegLeft: { rotation: [0.03, 0, 0] },
        lowerLegRight: { rotation: [0.03, 0, 0] }
      }
    },
    {
      // Back to exhaled for a seamless loop
      time: 4.0,
      transforms: {
        torso: { position: [0, 0, 0], rotation: [0.02, 0, 0] },
        head: { rotation: [0, 0, 0] },
        armLeft: { rotation: [0.05, 0, 0.02] },
        armRight: { rotation: [0.05, 0, -0.02] },
        lowerArmLeft: { rotation: [-0.12, 0, 0] },
        lowerArmRight: { rotation: [-0.12, 0, 0] },
        legLeft: { rotation: [0, 0, 0] },
        legRight: { rotation: [0, 0, 0] },
        lowerLegLeft: { rotation: [0.03, 0, 0] },
        lowerLegRight: { rotation: [0.03, 0, 0] }
      }
    }
  ]
}
export default idle;
