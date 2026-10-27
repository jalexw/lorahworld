"use client";

import type { ReactElement } from "react";
import { Button } from "@schemavaults/ui";
import type { CraftingCategoryId } from "@lorahworld/common/Crafting";
import type { ICraftingCategoryView } from "@/game/crafting/crafting-view";

export interface CraftingCategoryTabsProps {
  categories: readonly ICraftingCategoryView[];
  selected: CraftingCategoryId;
  onSelect: (category: CraftingCategoryId) => void;
}

/** The crafting dialog's category row, each tab badged with what it can make now. */
export default function CraftingCategoryTabs({
  categories,
  selected,
  onSelect,
}: CraftingCategoryTabsProps): ReactElement {
  return (
    <div role="tablist" aria-label="Recipe categories" className="flex flex-row flex-wrap gap-2">
      {categories.map((view) => (
        <Button
          key={view.category}
          role="tab"
          aria-selected={view.category === selected}
          variant={view.category === selected ? "default" : "outline"}
          size="sm"
          onClick={(): void => onSelect(view.category)}
          className="pointer-events-auto hover:cursor-pointer"
        >
          {view.name}
          {view.craftable > 0 && (
            <span
              aria-label={`${view.craftable} ready to craft`}
              className="ml-1 rounded-full bg-emerald-500 px-1.5 text-[10px] font-bold leading-4 text-white"
            >
              {view.craftable}
            </span>
          )}
        </Button>
      ))}
    </div>
  );
}
