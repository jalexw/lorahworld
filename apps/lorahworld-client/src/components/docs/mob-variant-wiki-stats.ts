// mob-variant-wiki-stats.ts
//
// What the wiki says about a mob type's variants (`MobTypeDefinition.variants`,
// see `@lorahworld/common/Combat`'s `mob-variants`): the looks it comes in and
// how often each turns up, on its mob entry, and the choices the entry's 3D
// preview offers to dress its model in.

import {
  getMobVariantShare,
  listMobVariants,
  type MobTypeDefinition,
} from "@lorahworld/common/Combat";
import type { WikiStat } from "./wiki-stat-list";
import { formatNumber } from "./stat-formatting";

/** One look the preview can show a mob in (plain data: it crosses to the client). */
export interface IMobPreviewVariantOption {
  variant_id: string;
  display_name: string;
}

/** The looks a mob's preview can switch between (empty for a type with one). */
export function listMobPreviewVariantOptions(
  definition: MobTypeDefinition,
): IMobPreviewVariantOption[] {
  return listMobVariants(definition).map(({ variant_id, display_name }) => ({
    variant_id,
    display_name,
  }));
}

/** A mob's "Variants" row — "Brown (55%), Grey (27%), …" — or null for a type with one look. */
export function describeMobVariants(definition: MobTypeDefinition): WikiStat | null {
  const variants = listMobVariants(definition);
  if (variants.length === 0) {
    return null;
  }
  return {
    label: "Variants",
    value: variants
      .map(
        (variant) =>
          `${variant.display_name} (${formatNumber(getMobVariantShare(definition, variant) * 100, 0)}%)`,
      )
      .join(", "),
    hint: "How often a fresh one turns up in each coat; only the look differs",
  };
}
