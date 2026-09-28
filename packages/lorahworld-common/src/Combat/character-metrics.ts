// Character-derived combat measurements. Where a spell leaves a caster's
// body — and how big a target they are — is derived from the rig their
// appearance is drawn on and scaled by their height, in
// `player/character-metrics.ts`; this module re-exports the combat slice of
// it so combat code keeps importing from `@/Combat`.

export {
  getSpellCastHeight,
  getPlayerHitboxRadius,
  getPlayerHitboxCenterHeight,
} from "@/player/character-metrics";
export type { TMeasuredAppearance as THeightScaledAppearance } from "@/player/character-metrics";
