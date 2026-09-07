
export interface AnimationKeyframe {
  time: number
  transforms: {
    [k: string]: {
      position?: [number, number, number]
      rotation?: [number, number, number]
      scale?: [number, number, number]
    }
  }
}

export interface AnimationClipConfig<TName extends string = string> {
  id: TName;
  label: string;
  duration: number;
  loop: boolean;
  /**
   * Whether the weapon arm keeps the equipped item's carry pose (held out in
   * front, as the item type's grip configures — see `HeldItemGrip`) while
   * this clip plays; the pose composes with the clip's own arm motion.
   * Defaults to `true`. Set `false` on clips that take the arm somewhere
   * else entirely (a jump, a swing, a cast), which then play from the rig's
   * plain rest pose; the pose eases back in as the clip crossfades out.
   */
  carriesHeldItem?: boolean;
  keyframes: AnimationKeyframe[]
}

export type AnimationClipConfigLoader<TName extends string = string> = () => Promise<AnimationClipConfig<TName>>;
