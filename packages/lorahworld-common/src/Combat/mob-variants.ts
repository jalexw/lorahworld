// mob-variants.ts
//
// Variants of a mob type: the same creature in another coat — a grey or a
// white rabbit, a black bear. A type lists its variants on its registry
// entry (`MobTypeDefinition.variants`, the first being the default); they
// are purely cosmetic, so stats, AI and hitbox never look at them. The
// server rolls one by weight when a mob spawns and stamps its id on the mob
// (`ServerMobState.variant_id`), the per-tick `mobStateUpdated` snapshot
// carries it, and the client's model for the type picks its palette by it.

import type { z as zod } from "zod";
import type {
  IMobVariantDefinition,
  MobTypeDefinition,
} from "./MobTypeDefinition";
import { getWeightedShare, pickWeighted } from "./weighted-pick";

/** What a variant id looks like: lowercase snake_case, at most 32 characters. */
export const MOB_VARIANT_ID_PATTERN = /^[a-z][a-z0-9_]{0,31}$/;

/**
 * Schema for a mob's variant id on the wire and in the game state. Only the
 * shape is checked: which ids a type has is the registry's business, and a
 * client drawing an id it does not know falls back to the type's default.
 */
export function createMobVariantIdSchema(z: typeof zod) {
  return z.string().regex(MOB_VARIANT_ID_PATTERN);
}

/** The variants a mob type comes in (empty for a type with just the one look). */
export function listMobVariants(
  definition: MobTypeDefinition,
): readonly IMobVariantDefinition[] {
  return definition.variants ?? [];
}

/** A type's default variant (its first), or null for a type without variants. */
export function getDefaultMobVariant(
  definition: MobTypeDefinition,
): IMobVariantDefinition | null {
  return listMobVariants(definition)[0] ?? null;
}

/**
 * The variant a mob of this type with this variant id wears: the one with
 * that id, or — for a missing or unknown id — the type's default. Null for
 * a type without variants.
 */
export function resolveMobVariant(
  definition: MobTypeDefinition,
  variant_id: string | undefined,
): IMobVariantDefinition | null {
  const variants = listMobVariants(definition);
  return (
    variants.find((variant) => variant.variant_id === variant_id) ??
    getDefaultMobVariant(definition)
  );
}

/**
 * Roll the variant a freshly spawned mob of this type wears, weighted by
 * the variants' spawn weights; undefined for a type without variants.
 * `roll` is a random source in [0, 1), injectable for tests.
 */
export function rollMobVariantId(
  definition: MobTypeDefinition,
  roll: () => number = Math.random,
): string | undefined {
  return pickWeighted(listMobVariants(definition), roll)?.variant_id;
}

/** How often a fresh mob of the type wears this variant, in [0, 1]. */
export function getMobVariantShare(
  definition: MobTypeDefinition,
  variant: IMobVariantDefinition,
): number {
  return getWeightedShare(variant, listMobVariants(definition));
}
