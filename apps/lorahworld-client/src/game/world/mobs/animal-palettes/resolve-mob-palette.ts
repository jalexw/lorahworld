// resolve-mob-palette.ts
//
// How a model of a mob type with variants picks its palette: by the
// mob's variant id, falling back to the type's default variant.

/**
 * The palette a model draws a mob in: the one for its variant id, or the
 * default's for a missing or unknown id (a mob from before its type had
 * variants, or a variant this client has never heard of).
 */
export function resolveMobPalette<TVariantId extends string, TPalette>(
  palettes: Readonly<Record<TVariantId, TPalette>>,
  variant_id: string | undefined,
  default_variant_id: TVariantId,
): TPalette {
  if (variant_id !== undefined && Object.hasOwn(palettes, variant_id)) {
    return palettes[variant_id as TVariantId];
  }
  return palettes[default_variant_id];
}
