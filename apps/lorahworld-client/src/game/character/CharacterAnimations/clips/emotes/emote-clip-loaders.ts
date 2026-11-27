import type { IPlayerModelShape } from "@lorahworld/common/player";
import type { AnimationClipConfig } from "../../AnimationClipConfig";

/**
 * The emotes' own clips (spread into `CHARACTER_ANIMATION_CLIP_LOADERS`),
 * each loaded lazily like the rest. Which emote plays which is the
 * client's `game/emotes/emote-clips.ts`. The cheer's dip and the sit's
 * drop are built from the rig's own legs, like the crouch.
 */
export const EMOTE_CLIP_LOADERS = {
  emote_wave: async (): Promise<AnimationClipConfig<"emote_wave">> =>
    (await import("./wave")).default,
  emote_bow: async (): Promise<AnimationClipConfig<"emote_bow">> =>
    (await import("./bow")).default,
  emote_cheer: async (shape: IPlayerModelShape): Promise<AnimationClipConfig<"emote_cheer">> =>
    (await import("./cheer")).createCheerClip(shape),
  emote_clap: async (): Promise<AnimationClipConfig<"emote_clap">> =>
    (await import("./clap")).default,
  emote_point: async (): Promise<AnimationClipConfig<"emote_point">> =>
    (await import("./point")).default,
  emote_shrug: async (): Promise<AnimationClipConfig<"emote_shrug">> =>
    (await import("./shrug")).default,
  emote_dance: async (): Promise<AnimationClipConfig<"emote_dance">> =>
    (await import("./dance")).default,
  emote_sit_down: async (
    shape: IPlayerModelShape,
  ): Promise<AnimationClipConfig<"emote_sit_down">> =>
    (await import("./sitting")).createSittingDownClip(shape),
  emote_sit: async (shape: IPlayerModelShape): Promise<AnimationClipConfig<"emote_sit">> =>
    (await import("./sitting")).createSittingClip(shape),
} satisfies Record<string, (shape: IPlayerModelShape) => Promise<AnimationClipConfig<string>>>;
