// bow-shot.ts
//
// The pure math of a bow shot, shared by the server (which looses the
// arrows) and the client (which paces the draw it animates and shows the
// charge): how long a draw takes, how far along one is, and what a release
// at that point sends flying.

import type { BowDefinition } from "./BowDefinition";
import type { IArcheryModifiers } from "./archery-modifiers";
import {
  ARROW_GRAVITY,
  BOW_MIN_ARROW_SPEED_FRACTION,
  BOW_MIN_DRAW_FRACTION,
  VOLLEY_SPREAD_RADIANS,
} from "./archery-constants";

/** Seconds a full draw of this bow takes this archer. */
export function getBowDrawSeconds(
  bow: BowDefinition,
  modifiers: IArcheryModifiers,
): number {
  return bow.draw_seconds * modifiers.draw_time_multiplier;
}

/** How far through a draw of `draw_seconds` the archer is, in [0, 1]. */
export function getBowDrawFraction(
  elapsed_seconds: number,
  draw_seconds: number,
): number {
  if (!(draw_seconds > 0)) {
    return 1;
  }
  return Math.min(1, Math.max(0, elapsed_seconds / draw_seconds));
}

/** Whether a release this far into the draw looses an arrow. */
export function canLooseAtDrawFraction(draw_fraction: number): boolean {
  return draw_fraction >= BOW_MIN_DRAW_FRACTION;
}

/** What one release sends flying. */
export interface IArrowShot {
  draw_fraction: number;
  /** Released at full draw: Deadeye's bonus and a Volley apply. */
  full_draw: boolean;
  /** Damage each arrow carries. */
  damage: number;
  /** Launch speed of each arrow. */
  speed: number;
  /** The pull of gravity on each arrow in flight. */
  gravity: number;
  /** How many arrows leave the string (one, or a volley's fan). */
  arrow_count: number;
}

/**
 * The shot a release at `draw_fraction` looses, or null when the draw is
 * too short to loose anything (the bow is simply lowered). Damage climbs
 * linearly with the draw, speed from `BOW_MIN_ARROW_SPEED_FRACTION` of the
 * full speed; the archer's skills scale both, weaken gravity, and — at full
 * draw only — add Deadeye's damage and Volley's extra arrows.
 */
export function computeArrowShot(
  bow: BowDefinition,
  draw_fraction: number,
  modifiers: IArcheryModifiers,
): IArrowShot | null {
  const fraction: number = Math.min(1, Math.max(0, draw_fraction));
  if (!canLooseAtDrawFraction(fraction)) {
    return null;
  }
  const full_draw: boolean = fraction >= 1;
  const damage: number =
    bow.damage *
    fraction *
    modifiers.damage_multiplier *
    (full_draw ? modifiers.full_draw_damage_multiplier : 1);
  const speed: number =
    bow.arrow_speed *
    (BOW_MIN_ARROW_SPEED_FRACTION + (1 - BOW_MIN_ARROW_SPEED_FRACTION) * fraction) *
    modifiers.speed_multiplier;
  return {
    draw_fraction: fraction,
    full_draw,
    damage,
    speed,
    gravity: ARROW_GRAVITY * modifiers.gravity_multiplier,
    arrow_count: 1 + (full_draw ? modifiers.volley_arrows : 0),
  };
}

/**
 * The yaw offset of each arrow of a shot: the first straight down the aim,
 * the rest fanned alternately to either side of it.
 */
export function getVolleyYawOffsets(
  arrow_count: number,
  spread: number = VOLLEY_SPREAD_RADIANS,
): number[] {
  const offsets: number[] = [];
  for (let index = 0; index < Math.max(1, Math.floor(arrow_count)); index++) {
    const step: number = Math.ceil(index / 2);
    offsets.push(index === 0 ? 0 : (index % 2 === 1 ? -1 : 1) * step * spread);
  }
  return offsets;
}
