import type { z as zod } from "zod";

/** The optional character identity pair carried by player-reference events. */
export interface IOptionalCharacterIdentity {
  character_id?: string | undefined;
  character_name?: string | undefined;
}

/**
 * A player either has a character selected — in which case both
 * `character_id` and `character_name` describe it — or has not selected one
 * yet, in which case neither is set. One without the other is never
 * meaningful, so reject it rather than leaving consumers to guess.
 *
 * Intended for `.superRefine()` on any schema carrying the optional pair; the
 * issue is reported on whichever of the two fields is missing.
 */
export function createCharacterIdentityPairingRefinement(z: typeof zod) {
  return function refineCharacterIdentityPairing(
    value: IOptionalCharacterIdentity,
    ctx: zod.RefinementCtx,
  ): void {
    const hasCharacterId: boolean = !!value.character_id;
    const hasCharacterName: boolean = !!value.character_name;
    if (hasCharacterId === hasCharacterName) {
      return;
    }
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: [hasCharacterId ? "character_name" : "character_id"],
      message: hasCharacterId
        ? "'character_name' is required when 'character_id' is set!"
        : "'character_id' is required when 'character_name' is set!",
    });
  };
}

/** A character identity pair that also carries the character's appearance. */
export interface IOptionalCharacterAppearance
  extends IOptionalCharacterIdentity {
  character_appearance?: unknown;
}

/**
 * Events that describe how a player looks carry the appearance for exactly the
 * players that have a character selected: an appearance without a character
 * belongs to nobody, and a character without its appearance cannot be drawn.
 *
 * Intended for `.superRefine()` *after*
 * {@link createCharacterIdentityPairingRefinement}, which already ties
 * `character_id` and `character_name` together.
 */
export function createCharacterAppearancePairingRefinement(z: typeof zod) {
  return function refineCharacterAppearancePairing(
    value: IOptionalCharacterAppearance,
    ctx: zod.RefinementCtx,
  ): void {
    const hasCharacterId: boolean = !!value.character_id;
    const hasAppearance: boolean = !!value.character_appearance;
    if (hasCharacterId === hasAppearance) {
      return;
    }
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: [hasCharacterId ? "character_appearance" : "character_id"],
      message: hasCharacterId
        ? "'character_appearance' is required when 'character_id' is set!"
        : "'character_id' is required when 'character_appearance' is set!",
    });
  };
}

export default createCharacterIdentityPairingRefinement;
