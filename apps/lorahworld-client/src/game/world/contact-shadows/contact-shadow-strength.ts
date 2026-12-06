// contact-shadow-strength.ts
//
// How dark the contact shadows are, given what the sky's real shadows are
// doing: at their darkest when nothing else grounds a character (shadows
// off, or a quality at which characters cast none, or a light too dim to
// cast — night, a cavern), and held back to a faint occlusion under the
// feet while a real shadow already falls from them, so the two never add
// up to a black puddle. Pure.

/** A contact shadow's opacity at its heart when it is all that grounds a body. */
export const CONTACT_SHADOW_OPACITY = 0.55 as const satisfies number;
/** The share of that kept under a body throwing a full real shadow. */
export const CONTACT_SHADOW_UNDER_REAL_SHADOW = 0.45 as const satisfies number;

export interface IContactShadowStrengthInputs {
  /** Whether the scene draws shadow maps at all. */
  shadows_on: boolean;
  /** Whether characters and mobs cast into them (the quality's call). */
  characters_cast: boolean;
  /** How dark the sky light's shadows are now, in [0, 1] (0 = too dim to cast). */
  shadow_strength: number;
}

/** The contact shadows' overall strength, in [0, CONTACT_SHADOW_OPACITY]. */
export function resolveContactShadowStrength(inputs: IContactShadowStrengthInputs): number {
  const real: number =
    inputs.shadows_on && inputs.characters_cast && Number.isFinite(inputs.shadow_strength)
      ? Math.min(1, Math.max(0, inputs.shadow_strength))
      : 0;
  return CONTACT_SHADOW_OPACITY * (1 - (1 - CONTACT_SHADOW_UNDER_REAL_SHADOW) * real);
}
