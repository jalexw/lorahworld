"use client";

import { useCallback, useEffect, useMemo, useState, type ReactElement } from "react";
import {
  Button,
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@schemavaults/ui";
import type { CraftingCategoryId } from "@lorahworld/common/Crafting";
import GameDialogContent from "@/game/hud/dialog/GameDialogContent";
import GameDialogClose from "@/game/hud/dialog/GameDialogClose";
import useCraftingDialogStore from "@/stores/useCraftingDialogStore";
import useInventoryStore from "@/stores/useInventoryStore";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import usePlayerGameMode from "@/game/hooks/usePlayerGameMode";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { playSoundEffect } from "@/game/audio/GameAudioPlayer";
import useCraftingStationsInReach from "@/game/crafting/useCraftingStationsInReach";
import {
  buildCraftingCategoryViews,
  describeStationsInReach,
  pickCraftingCategory,
  type ICraftingCategoryView,
  type ICraftingRecipeView,
} from "@/game/crafting/crafting-view";
import CraftingCategoryTabs from "./CraftingCategoryTabs";
import CraftingRecipeCard from "./CraftingRecipeCard";

/**
 * The crafting dialog (B key, the touch menu's Crafting button, or a right
 * click on a crafting station): the recipes by category — materials,
 * tools, building, stations, potions — each showing what it takes against
 * what you carry and whether its station is near. Server-authoritative
 * like the inventory menu: a click asks the server to craft (`craftItem`),
 * and the cards re-render from the `inventoryUpdated` snapshot that
 * answers it. Opened at a station it lands on that station's recipes.
 */
export default function CraftingDialog(): ReactElement {
  const open = useCraftingDialogStore((state) => state.open);
  const setOpen = useCraftingDialogStore((state) => state.setOpen);
  const requestedStation = useCraftingDialogStore((state) => state.requested_station);
  const slots = useInventoryStore((state) => state.slots);
  const synced = useInventoryStore((state) => state.synced);
  const uid: string = useActiveUserUid();
  const dead: boolean = usePlayerStatesStore(
    (state) => (state.player_states[uid]?.health ?? 1) <= 0,
  );
  const interacts: boolean = usePlayerGameMode(uid).interacts;
  const connectionRef = useGameServerConnectionRef();
  const stations = useCraftingStationsInReach(open);
  const [category, setCategory] = useState<CraftingCategoryId>("materials");

  // Opened at a station, land on what it makes
  useEffect(() => {
    if (open) {
      setCategory((current) => pickCraftingCategory(requestedStation, current));
    }
  }, [open, requestedStation]);

  const categories: ICraftingCategoryView[] = useMemo(
    () => (open ? buildCraftingCategoryViews(slots, stations) : []),
    [open, slots, stations],
  );
  const shown: ICraftingCategoryView | undefined = categories.find(
    (view) => view.category === category,
  );
  const enabled: boolean = synced && interacts && !dead;

  const onCraft = useCallback(
    (recipe: ICraftingRecipeView, count: number): void => {
      const connection = connectionRef.current;
      if (!connection) {
        return;
      }
      playSoundEffect(recipe.is_brew ? "brew_potion" : "craft_item");
      connection.craftItem({
        type: "craftItem",
        uid,
        recipe_id: recipe.recipe_id,
        count,
        timestamp: Date.now(),
      });
    },
    [connectionRef, uid],
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <GameDialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="font-display tracking-wide">Crafting</DialogTitle>
          <DialogDescription>
            {!interacts
              ? "Spectators look on: nothing can be crafted."
              : dead
                ? "You cannot craft while knocked out."
                : `${describeStationsInReach(stations)} Press B or Esc to close.`}
          </DialogDescription>
        </DialogHeader>
        <CraftingCategoryTabs
          categories={categories}
          selected={category}
          onSelect={setCategory}
        />
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2" aria-label="Recipes">
          {shown?.recipes.map((recipe) => (
            <CraftingRecipeCard
              key={recipe.recipe_id}
              recipe={recipe}
              enabled={enabled}
              onCraft={onCraft}
            />
          ))}
        </ul>
        <DialogFooter>
          <GameDialogClose asChild>
            <Button className="pointer-events-auto hover:cursor-pointer">Close</Button>
          </GameDialogClose>
        </DialogFooter>
      </GameDialogContent>
    </Dialog>
  );
}
