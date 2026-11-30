import type { IPlayerModelShape } from "@lorahworld/common/player";
import type { AnimationClipConfig } from './AnimationClipConfig'
import { STRIKE_CLIP_LOADERS } from './clips/strikes/strike-clip-loaders'
import { EMOTE_CLIP_LOADERS } from './clips/emotes/emote-clip-loaders'

/**
 * Every clip, loaded lazily for a given rig shape. Most clips are pure
 * rotations and ignore the shape; the crouch clips carry position tracks
 * (the hip drop) derived from the rig's leg lengths, so a rig style with
 * shorter legs gets its own build of them (see `loadAllCharacterAnimationClips`).
 */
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
  crouching: async (shape: IPlayerModelShape): Promise<AnimationClipConfig<"crouching">> => {
    return await import('./clips/crouching').then(mod => mod.createCrouchingClip(shape))
  },
  crouch_walking: async (shape: IPlayerModelShape): Promise<AnimationClipConfig<"crouch_walking">> => {
    return await import('./clips/crouch-walking').then(mod => mod.createCrouchWalkingClip(shape))
  },
  attacking: async (): Promise<AnimationClipConfig<"attacking">> => {
    return await import('./clips/attacking').then(mod => mod.default)
  },
  casting: async (): Promise<AnimationClipConfig<"casting">> => {
    return await import('./clips/casting').then(mod => mod.default)
  },
  bow_drawing: async (): Promise<AnimationClipConfig<"bow_drawing">> => {
    return await import('./clips/bow-drawing').then(mod => mod.default)
  },
  bow_release: async (): Promise<AnimationClipConfig<"bow_release">> => {
    return await import('./clips/bow-release').then(mod => mod.default)
  },
  // Casting a fishing line and reeling it in (upper body, like the bow's)
  fishing_cast: async (): Promise<AnimationClipConfig<"fishing_cast">> => {
    return await import('./clips/fishing/fishing-cast').then(mod => mod.default)
  },
  fishing_reel: async (): Promise<AnimationClipConfig<"fishing_reel">> => {
    return await import('./clips/fishing/fishing-reel').then(mod => mod.default)
  },
  // Afloat: treading water, the breaststroke and (sprinting) the front
  // crawl — the strokes lie the body forward at the rig's own waterline
  treading_water: async (): Promise<AnimationClipConfig<"treading_water">> => {
    return await import('./clips/swimming/treading-water').then(mod => mod.default)
  },
  swimming: async (shape: IPlayerModelShape): Promise<AnimationClipConfig<"swimming">> => {
    return await import('./clips/swimming/swimming').then(mod => mod.createSwimmingClip(shape))
  },
  swimming_fast: async (shape: IPlayerModelShape): Promise<AnimationClipConfig<"swimming_fast">> => {
    return await import('./clips/swimming/swimming-fast').then(mod => mod.createSwimmingFastClip(shape))
  },
  // Each melee strike's own clip (the sword's and the battleaxe's)
  ...STRIKE_CLIP_LOADERS,
  // Each emote's own clip (and the sit's sitting down)
  ...EMOTE_CLIP_LOADERS,
} satisfies Record<string, (shape: IPlayerModelShape) => Promise<AnimationClipConfig<string>>>;

export type CharacterAnimationClipId = (keyof typeof CHARACTER_ANIMATION_CLIP_LOADERS)

export { CHARACTER_ANIMATION_CLIP_LOADERS, CHARACTER_ANIMATION_CLIP_LOADERS as default };
