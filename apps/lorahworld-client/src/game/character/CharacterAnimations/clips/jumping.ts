import type { AnimationClipConfig } from "@/game/character";

const jumping: AnimationClipConfig<"jumping"> = {
  id: 'jumping',
  label: "Jumping",
  duration: 1.5,
  loop: true,
  keyframes: [
    {
      time: 0,
      transforms: {
        armLeft: { rotation: [-Math.PI/3, 0, Math.PI/6] },
        armRight: { rotation: [-Math.PI/3, 0, -Math.PI/6] },
        torso: { position: [0, 0, 0] }
      }
    },
    {
      time: 0.75,
      transforms: {
        torso: { position: [0, 0.3, 0] }
      }
    },
    {
      time: 1.5,
      transforms: {
        torso: { position: [0, 0, 0] }
      }
    }
  ]
}
export default jumping;
