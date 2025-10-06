import type { AnimationClipConfig } from "@/game/character";

const idle: AnimationClipConfig<"idle"> = {
  id: 'idle',
  label: "Idle",
  duration: 3.0,
  loop: true,
  keyframes: [
    {
      time: 0,
      transforms: {
        torso: { position: [0, 0, 0] }
      }
    },
    {
      time: 1.5,
      transforms: {
        torso: { position: [0, 0, 0] }
      }
    },
    {
      time: 3.0,
      transforms: {
        torso: { position: [0, 0, 0] }
      }
    }
  ]
}
export default idle;
