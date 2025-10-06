"use client";

import type { AnimationClipConfig } from "@/game/character";
const walking: AnimationClipConfig<"walking"> = {
  id: 'walking',
  label: "Walking",
  duration: 1.0,
  loop: true,
  keyframes: [
    {
      time: 0,
      transforms: {
        armLeft: { rotation: [0.5, 0, 0.3] },
        armRight: { rotation: [-0.5, 0, -0.3] },
        legLeft: { rotation: [-0.3, 0, 0] },
        legRight: { rotation: [0.3, 0, 0] },
        torso: { position: [0, 0, 0] }
      }
    },
    {
      time: 0.5,
      transforms: {
        armLeft: { rotation: [-0.5, 0, 0.3] },
        armRight: { rotation: [0.5, 0, -0.3] },
        legLeft: { rotation: [0.3, 0, 0] },
        legRight: { rotation: [-0.3, 0, 0] },
        torso: { position: [0, 0.05, 0] }
      }
    },
    {
      time: 1.0,
      transforms: {
        armLeft: { rotation: [0.5, 0, 0.3] },
        armRight: { rotation: [-0.5, 0, -0.3] },
        legLeft: { rotation: [-0.3, 0, 0] },
        legRight: { rotation: [0.3, 0, 0] },
        torso: { position: [0, 0, 0] }
      }
    }
  ]
}


export default walking;
