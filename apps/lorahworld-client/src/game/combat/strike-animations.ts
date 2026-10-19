// strike-animations.ts
//
// How each melee strike looks and sounds on the client: the clip the
// character's rig plays for it, how long that clip overrides the movement
// animation (its own duration), and the sound played with it. A `Record`
// over the common package's strike ids, so a new strike is a type error
// here until it has an animation. The first-person view model's arc is
// keyed by the clip (`getFirstPersonActionKind`).
//
// Only the attacker's own client plays these (the server sends no strike
// events), like every other one-shot combat animation.

import type { MeleeStrikeId } from "@lorahworld/common/Combat";
import type { CharacterAnimationClipId } from "@/game/character/CharacterAnimations/CharacterAnimationClipLoaders";
import type { SoundEffectId } from "@/game/audio/sound-effects";

export interface IStrikeAnimation {
  /** The clip the character's rig plays. */
  readonly clip_id: CharacterAnimationClipId;
  /**
   * How long the clip plays for — exactly its `duration` (the animation
   * tests check) — overriding the movement animation, or, for an
   * upper-body clip, playing over its legs.
   */
  readonly duration_seconds: number;
  /** The sound played as the strike is made, timed to the clip's blow. */
  readonly sound: SoundEffectId;
}

export const STRIKE_ANIMATIONS: Record<MeleeStrikeId, IStrikeAnimation> = {
  // Whatever is in hand (a stick, a stone axe, a fist): the plain swing,
  // which mining and placing blocks play too
  swing: { clip_id: "attacking", duration_seconds: 0.35, sound: "melee_attack" },
  // The sword
  sword_slash: { clip_id: "sword_slash", duration_seconds: 0.4, sound: "sword_slash" },
  thrust: { clip_id: "sword_thrust", duration_seconds: 0.5, sound: "sword_thrust" },
  crushing_blow: {
    clip_id: "sword_crushing_blow",
    duration_seconds: 0.7,
    sound: "crushing_blow",
  },
  whirlwind: { clip_id: "sword_whirlwind", duration_seconds: 0.75, sound: "whirlwind" },
  // The battleaxe
  cleave: { clip_id: "axe_cleave", duration_seconds: 0.55, sound: "axe_cleave" },
  reaping_sweep: {
    clip_id: "axe_reaping_sweep",
    duration_seconds: 0.65,
    sound: "reaping_sweep",
  },
  sunder: { clip_id: "axe_sunder", duration_seconds: 0.85, sound: "sunder" },
  earthshaker: { clip_id: "axe_earthshaker", duration_seconds: 1.0, sound: "earthshaker" },
};

export function getStrikeAnimation(strike_id: MeleeStrikeId): IStrikeAnimation {
  const animation = STRIKE_ANIMATIONS[strike_id];
  if (!animation) {
    throw new Error(`No animation for melee strike '${String(strike_id)}'`);
  }
  return animation;
}
