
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
  /**
   * For a locomotion clip (walk, run, sprint, crouch walk): the ground speed
   * in world units per second the clip is drawn for. The animation
   * controller plays it at `speed / groundSpeed`, clamped (see
   * `locomotion-playback.ts`), so the stride quickens as the character
   * speeds up instead of the feet skating. Every locomotion clip starts
   * with the left foot planted in front, so a switch between two of them
   * carries the stride's phase across. Leave unset for any other clip; it
   * always plays at normal speed.
   */
  groundSpeed?: number;
  /**
   * An upper-body clip (drawing and loosing a bow) animates only what is
   * above the waist, and plays *over* the movement clip's legs instead of
   * replacing the whole body: the controller runs the movement clip's
   * lower-body variant underneath it (see `animation-layers.ts`), so the
   * character can walk, run or crouch while it plays. Its keyframes must
   * not touch the legs or the torso's position.
   */
  upperBody?: boolean;
  keyframes: AnimationKeyframe[]
}

export type AnimationClipConfigLoader<TName extends string = string> = () => Promise<AnimationClipConfig<TName>>;

/**
 * Loads (or builds) a clip for one rig shape. Clips whose keyframes are
 * pure rotations ignore the shape; clips with position tracks derive them
 * from it.
 */
export type AnimationClipConfigLoaderForRig<TName extends string = string> = (
  shape: import("@lorahworld/common/player").IPlayerModelShape,
) => Promise<AnimationClipConfig<TName>>;
