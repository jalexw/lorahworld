"use client";

import type { ReactElement } from "react";
import { Button, cn } from "@schemavaults/ui";
import type { ICraftingRecipeView } from "@/game/crafting/crafting-view";

export interface CraftingRecipeCardProps {
  recipe: ICraftingRecipeView;
  /** False while the player cannot craft at all (dead, a spectator). */
  enabled: boolean;
  onCraft: (recipe: ICraftingRecipeView, count: number) => void;
}

function ItemIcon({ src, className }: { src: string; className: string }): ReactElement {
  return (
    <img
      src={src}
      alt=""
      aria-hidden
      className={cn("shrink-0 select-none object-contain [image-rendering:pixelated]", className)}
    />
  );
}

/**
 * One recipe in the crafting dialog: what it makes, the station it needs
 * (lit when one is near), each ingredient with how many you carry against
 * how many it takes (red when short), what it trains, and the buttons —
 * craft one, or as many as you can at once.
 */
export default function CraftingRecipeCard({
  recipe,
  enabled,
  onCraft,
}: CraftingRecipeCardProps): ReactElement {
  const ready: boolean = enabled && recipe.max_crafts > 0;
  return (
    <li
      data-recipe-id={recipe.recipe_id}
      className={cn(
        "flex flex-col gap-1.5 rounded-lg border p-2",
        ready ? "border-emerald-400/70 bg-emerald-400/10" : "border-border bg-muted/40",
      )}
    >
      <div className="flex flex-row items-center gap-2">
        <ItemIcon src={recipe.output_icon_path} className="h-9 w-9" />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold leading-tight">
            {recipe.output_name}
            {recipe.output_quantity > 1 && (
              <span className="ml-1 tabular-nums text-muted-foreground">×{recipe.output_quantity}</span>
            )}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {recipe.station ? (
              <span className={recipe.station.in_reach ? "text-emerald-300" : "text-amber-300"}>
                {recipe.station.display_name}
              </span>
            ) : (
              "By hand"
            )}
            {recipe.trains && (
              <span>
                {" · "}+{recipe.trains.experience} {recipe.trains.tree_name} XP
              </span>
            )}
          </span>
        </div>
      </div>
      <ul className="flex flex-row flex-wrap gap-1" aria-label="Ingredients">
        {recipe.ingredients.map((ingredient) => (
          <li
            key={ingredient.key}
            title={ingredient.label}
            className={cn(
              "flex flex-row items-center gap-1 rounded border px-1 py-0.5 text-[11px] tabular-nums",
              ingredient.satisfied
                ? "border-border bg-background/40"
                : "border-red-400/60 bg-red-500/10 text-red-200",
            )}
          >
            <ItemIcon src={ingredient.icon_path} className="h-4 w-4" />
            <span className="max-w-[9rem] truncate">{ingredient.label}</span>
            <span>
              {Math.min(ingredient.have, 999)}/{ingredient.need}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-row items-center justify-between gap-2">
        <span
          className={cn("text-[11px]", ready ? "text-emerald-300" : "text-muted-foreground")}
        >
          {ready && recipe.max_crafts > 1 ? `Can make ${recipe.max_crafts}` : recipe.status}
        </span>
        <div className="flex flex-row gap-1">
          <Button
            size="sm"
            disabled={!ready}
            onClick={(): void => onCraft(recipe, 1)}
            className="pointer-events-auto h-7 px-2 hover:cursor-pointer"
          >
            {recipe.is_brew ? "Brew" : "Craft"}
          </Button>
          {ready && recipe.max_crafts > 1 && (
            <Button
              size="sm"
              variant="outline"
              onClick={(): void => onCraft(recipe, recipe.max_crafts)}
              className="pointer-events-auto h-7 px-2 hover:cursor-pointer"
            >
              All ×{recipe.max_crafts}
            </Button>
          )}
        </div>
      </div>
    </li>
  );
}
