
import type { AnimationKeyframe } from './AnimationClipConfig';

// Helper to create common animation patterns
export const AnimationBuilder = {
  // Create a simple looping animation
  createLoop: (name: string, duration: number, frames: AnimationKeyframe[]) => ({
    name,
    duration,
    loop: true,
    keyframes: frames
  }),

  // Create a one-shot animation
  createOneShot: (name: string, duration: number, frames: AnimationKeyframe[]) => ({
    name,
    duration,
    loop: false,
    keyframes: frames
  }),

  // Helper to create arm swing patterns
  createArmSwing: (leftX: number, rightX: number, time: number): Partial<AnimationKeyframe['transforms']> => ({
    armLeft: { rotation: [leftX, 0, 0.3] },
    armRight: { rotation: [rightX, 0, -0.3] }
  }),

  // Helper to create leg movement patterns
  createLegMovement: (leftX: number, rightX: number): Partial<AnimationKeyframe['transforms']> => ({
    legLeft: { rotation: [leftX, 0, 0] },
    legRight: { rotation: [rightX, 0, 0] }
  }),

  // Helper for body bounce
  createBodyBounce: (y: number): Partial<AnimationKeyframe['transforms']> => ({
    torso: { position: [0, y, 0] }
  })
}

// // Extended animation library - easy to add dozens more!
// export const EXTENDED_ANIMATIONS = {
//   // Combat animations
//   attacking: AnimationBuilder.createOneShot('attacking', 0.6, [
//     {
//       time: 0,
//       transforms: {
//         armRight: { rotation: [-Math.PI/2, 0, -Math.PI/4] },
//         torso: { rotation: [0, Math.PI/8, 0] }
//       }
//     },
//     {
//       time: 0.3,
//       transforms: {
//         armRight: { rotation: [Math.PI/4, 0, -Math.PI/4] },
//         torso: { rotation: [0, -Math.PI/8, 0] }
//       }
//     },
//     {
//       time: 0.6,
//       transforms: {
//         armRight: { rotation: [0, 0, -0.3] },
//         torso: { rotation: [0, 0, 0] }
//       }
//     }
//   ]),

//   blocking: AnimationBuilder.createLoop('blocking', 1.0, [
//     {
//       time: 0,
//       transforms: {
//         armLeft: { rotation: [-Math.PI/3, 0, Math.PI/3] },
//         armRight: { rotation: [-Math.PI/3, 0, -Math.PI/3] },
//         torso: { position: [0, -0.1, 0] }
//       }
//     }
//   ]),

//   // Movement variations
//   running: AnimationBuilder.createLoop('running', 0.6, [
//     {
//       time: 0,
//       transforms: {
//         ...AnimationBuilder.createArmSwing(1.2, -1.2, 0),
//         ...AnimationBuilder.createLegMovement(-0.6, 0.6),
//         ...AnimationBuilder.createBodyBounce(0.1)
//       }
//     },
//     {
//       time: 0.3,
//       transforms: {
//         ...AnimationBuilder.createArmSwing(-1.2, 1.2, 0.3),
//         ...AnimationBuilder.createLegMovement(0.6, -0.6),
//         ...AnimationBuilder.createBodyBounce(0.15)
//       }
//     },
//     {
//       time: 0.6,
//       transforms: {
//         ...AnimationBuilder.createArmSwing(1.2, -1.2, 0.6),
//         ...AnimationBuilder.createLegMovement(-0.6, 0.6),
//         ...AnimationBuilder.createBodyBounce(0.1)
//       }
//     }
//   ]),

//   sneaking: AnimationBuilder.createLoop('sneaking', 2.0, [
//     {
//       time: 0,
//       transforms: {
//         ...AnimationBuilder.createArmSwing(0.2, -0.2, 0),
//         ...AnimationBuilder.createLegMovement(-0.15, 0.15),
//         torso: { position: [0, -0.3, 0] }
//       }
//     },
//     {
//       time: 1.0,
//       transforms: {
//         ...AnimationBuilder.createArmSwing(-0.2, 0.2, 1.0),
//         ...AnimationBuilder.createLegMovement(0.15, -0.15),
//         torso: { position: [0, -0.25, 0] }
//       }
//     },
//     {
//       time: 2.0,
//       transforms: {
//         ...AnimationBuilder.createArmSwing(0.2, -0.2, 2.0),
//         ...AnimationBuilder.createLegMovement(-0.15, 0.15),
//         torso: { position: [0, -0.3, 0] }
//       }
//     }
//   ]),

//   // Emote animations
//   waving: AnimationBuilder.createLoop('waving', 1.5, [
//     {
//       time: 0,
//       transforms: {
//         armRight: { rotation: [-Math.PI/2, 0, -Math.PI/6] }
//       }
//     },
//     {
//       time: 0.3,
//       transforms: {
//         armRight: { rotation: [-Math.PI/2, 0, Math.PI/6] }
//       }
//     },
//     {
//       time: 0.6,
//       transforms: {
//         armRight: { rotation: [-Math.PI/2, 0, -Math.PI/6] }
//       }
//     },
//     {
//       time: 0.9,
//       transforms: {
//         armRight: { rotation: [-Math.PI/2, 0, Math.PI/6] }
//       }
//     },
//     {
//       time: 1.5,
//       transforms: {
//         armRight: { rotation: [0, 0, -0.3] }
//       }
//     }
//   ]),

//   dancing: AnimationBuilder.createLoop('dancing', 2.0, [
//     {
//       time: 0,
//       transforms: {
//         armLeft: { rotation: [-Math.PI/4, 0, Math.PI/4] },
//         armRight: { rotation: [-Math.PI/4, 0, -Math.PI/4] },
//         torso: { position: [0, 0.1, 0], rotation: [0, Math.PI/8, 0] }
//       }
//     },
//     {
//       time: 0.5,
//       transforms: {
//         armLeft: { rotation: [Math.PI/4, 0, Math.PI/2] },
//         armRight: { rotation: [Math.PI/4, 0, -Math.PI/2] },
//         torso: { position: [0, 0.2, 0], rotation: [0, -Math.PI/8, 0] }
//       }
//     },
//     {
//       time: 1.0,
//       transforms: {
//         armLeft: { rotation: [-Math.PI/4, 0, Math.PI/4] },
//         armRight: { rotation: [-Math.PI/4, 0, -Math.PI/4] },
//         torso: { position: [0, 0.1, 0], rotation: [0, Math.PI/8, 0] }
//       }
//     },
//     {
//       time: 1.5,
//       transforms: {
//         armLeft: { rotation: [Math.PI/4, 0, Math.PI/2] },
//         armRight: { rotation: [Math.PI/4, 0, -Math.PI/2] },
//         torso: { position: [0, 0.2, 0], rotation: [0, -Math.PI/8, 0] }
//       }
//     },
//     {
//       time: 2.0,
//       transforms: {
//         armLeft: { rotation: [-Math.PI/4, 0, Math.PI/4] },
//         armRight: { rotation: [-Math.PI/4, 0, -Math.PI/4] },
//         torso: { position: [0, 0.1, 0], rotation: [0, Math.PI/8, 0] }
//       }
//     }
//   ]),

//   celebrating: AnimationBuilder.createLoop('celebrating', 1.2, [
//     {
//       time: 0,
//       transforms: {
//         armLeft: { rotation: [-Math.PI/2, 0, Math.PI/2] },
//         armRight: { rotation: [-Math.PI/2, 0, -Math.PI/2] },
//         torso: { position: [0, 0.2, 0] }
//       }
//     },
//     {
//       time: 0.6,
//       transforms: {
//         torso: { position: [0, 0.3, 0] }
//       }
//     },
//     {
//       time: 1.2,
//       transforms: {
//         torso: { position: [0, 0.2, 0] }
//       }
//     }
//   ])
// }

// Easy way to register new animations
export function registerAnimations(animations: Record<string, any>) {
  // This would integrate with your animation system
  Object.entries(animations).forEach(([name, config]) => {
    // Add to your animation system here
    console.log(`Registered animation: ${name}`)
  })
}
