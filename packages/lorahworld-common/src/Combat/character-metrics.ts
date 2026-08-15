// Character-derived combat measurements. The base constants in
// combat-constants.ts describe the classic rig (height scale 1); a player's
// actual measurements are those bases times the height scale resolved from
// their appearance, which the client renders the character at uniformly. The
// server simulation and the client both derive through these helpers, so
// where a spell leaves a caster's body — and how big a target they are —
// always matches how tall their character is drawn.

import { getCharacterHeightScale } from "@/player/character-height";
import {
  SPELL_CAST_HEIGHT,
  PLAYER_HITBOX_RADIUS,
  PLAYER_HITBOX_CENTER_HEIGHT,
} from "./combat-constants";

/**
 * The slice of an appearance the combat measurements depend on. Callers can
 * hand in a full appearance, a partial one, or nothing at all (an appearance
 * the server never received resolves to the classic rig's measurements).
 */
export type THeightScaledAppearance =
  | { height?: number | undefined }
  | null
  | undefined;

/** Height above this caster's feet that their spells are launched from. */
export function getSpellCastHeight(appearance: THeightScaledAppearance): number {
  return SPELL_CAST_HEIGHT * getCharacterHeightScale(appearance);
}

/**
 * Radius of this player's combat hitbox sphere. The sphere scales with the
 * whole body (the model is scaled uniformly), so a taller character is a
 * proportionally bigger target and a shorter one a smaller target.
 */
export function getPlayerHitboxRadius(
  appearance: THeightScaledAppearance,
): number {
  return PLAYER_HITBOX_RADIUS * getCharacterHeightScale(appearance);
}

/** Height above this player's feet that their hitbox sphere is centered at. */
export function getPlayerHitboxCenterHeight(
  appearance: THeightScaledAppearance,
): number {
  return PLAYER_HITBOX_CENTER_HEIGHT * getCharacterHeightScale(appearance);
}
