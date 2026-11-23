// spells/effects/utility-effects.ts
//
// Spells that change the world or the caster's place in it: a field of flowers, a blink (striking on its way, for a storm step), crops ripened.
// Part of the `SpellEffect` union (`../SpellEffect.ts`).

import type { FlowerBlockType } from "@/Blocks/flower-block-types";
import type { IStatusEffectGrant } from "@/StatusEffects/StatusEffectGrant";

/**
 * A spell that makes flowers spring up from the grass around the caster:
 * placed on the block grid like planted flowers (and picked like them), a
 * few kinds to a field, each grown in its own clump. It cannot be cast
 * where no open, level grass lies within reach (the mana is kept).
 */
export interface SpellFlowerFieldConfig {
  readonly kind: "flower_field";
  /**
   * How far the field spreads: every grass cell whose centre lies within
   * this many blocks of the caster (horizontally, and no further above or
   * below them) may bloom.
   */
  readonly radius: number;
  /** The most flowers one cast plants — fewer where the grass runs out. */
  readonly max_flowers: number;
  /** How many kinds of flower one field mixes, each in its own clump. */
  readonly clumps: number;
  /** The flowers a field may grow, a few picked at random each cast. */
  readonly flowers: readonly FlowerBlockType[];
}

/**
 * The caster vanishes and reappears up to `distance` blocks along their
 * aim (level — the aim's pitch is ignored), carried there through the
 * world the way they would walk: stopped short by a wall, stepping up what
 * they could step up, and over a drop left in the air to fall.
 */
export interface SpellBlinkConfig {
  readonly kind: "blink";
  readonly distance: number;
  /**
   * A blink that strikes on its way (a storm step): every mob within
   * `radius` of the line the caster streaked along takes `damage` (for a
   * caster whose governing stat is at its base value) and the debuffs.
   * Omitted: the blink harms nothing.
   */
  readonly strike?: SpellPathStrike;
}

/** What a blink with a strike does to the mobs along its way. */
export interface SpellPathStrike {
  readonly radius: number;
  readonly damage: number;
  readonly effects?: readonly IStatusEffectGrant[];
}

/**
 * Growing blocks round the caster — crops, bee hives — move on `stages`
 * growth stages at once (never past ripe or full). Cannot be cast with
 * nothing to grow in reach (the mana is kept).
 */
export interface SpellGrowCropsConfig {
  readonly kind: "grow_crops";
  /** Every growing block within this many blocks of the caster grows. */
  readonly radius: number;
  readonly stages: number;
}
