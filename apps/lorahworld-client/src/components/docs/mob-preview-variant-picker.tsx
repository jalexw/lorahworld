"use client";

import type { ReactElement } from "react";
import { Button } from "@schemavaults/ui";
import type { IMobPreviewVariantOption } from "./mob-variant-wiki-stats";

/** The row of buttons that dresses the preview in each of the type's looks. */
export default function MobPreviewVariantPicker({
  variants,
  selected,
  onSelect,
}: {
  variants: readonly IMobPreviewVariantOption[];
  selected: string | undefined;
  onSelect: (variant_id: string) => void;
}): ReactElement {
  return (
    <div
      role="group"
      aria-label="Variant"
      className="absolute left-2 top-2 flex max-w-[calc(100%-7rem)] flex-row flex-wrap gap-1"
    >
      {variants.map((variant) => {
        const isSelected: boolean = variant.variant_id === selected;
        return (
          <Button
            key={variant.variant_id}
            type="button"
            size="sm"
            variant={isSelected ? "default" : "outline"}
            aria-pressed={isSelected}
            className="h-7 px-2 text-xs"
            onClick={(): void => {
              onSelect(variant.variant_id);
            }}
          >
            {variant.display_name}
          </Button>
        );
      })}
    </div>
  );
}
