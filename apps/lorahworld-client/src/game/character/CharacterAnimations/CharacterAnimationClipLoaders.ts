import type { AnimationClipConfig } from './AnimationClipConfig'

const CHARACTER_ANIMATION_CLIP_LOADERS = {
  idle: async (): Promise<AnimationClipConfig<"idle">> => {
    return await import('./clips/idle').then(mod => mod.default)
  },
  jumping: async (): Promise<AnimationClipConfig<"jumping">> => {
    return await import('./clips/jumping').then(mod => mod.default)
  },
  walking: async (): Promise<AnimationClipConfig<"walking">> => {
    return await import('./clips/walking').then(mod => mod.default)
  },
  running: async (): Promise<AnimationClipConfig<"running">> => {
    return await import('./clips/running').then(mod => mod.default)
  },
  sprinting: async (): Promise<AnimationClipConfig<"sprinting">> => {
    return await import('./clips/sprinting').then(mod => mod.default)
  },
  crouching: async (): Promise<AnimationClipConfig<"crouching">> => {
    return await import('./clips/crouching').then(mod => mod.default)
  },
  crouch_walking: async (): Promise<AnimationClipConfig<"crouch_walking">> => {
    return await import('./clips/crouch-walking').then(mod => mod.default)
  },
  attacking: async (): Promise<AnimationClipConfig<"attacking">> => {
    return await import('./clips/attacking').then(mod => mod.default)
  },
  casting: async (): Promise<AnimationClipConfig<"casting">> => {
    return await import('./clips/casting').then(mod => mod.default)
  }
};

export type CharacterAnimationClipId = (keyof typeof CHARACTER_ANIMATION_CLIP_LOADERS)

export { CHARACTER_ANIMATION_CLIP_LOADERS, CHARACTER_ANIMATION_CLIP_LOADERS as default };
