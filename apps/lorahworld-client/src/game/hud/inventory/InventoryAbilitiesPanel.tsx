"use client";

import type { ReactElement, ReactNode } from "react";
import { Button, cn } from "@schemavaults/ui";
import type { SkillId } from "@lorahworld/common/SkillTrees";
import type { IAbilitySummary } from "@/game/abilities/ability-summary";
import type { IItemAbilitiesPanelView } from "@/game/abilities/item-abilities-panel-view";
import InventoryMenuPanel from "./InventoryMenuPanel";

export interface InventoryAbilitiesPanelProps {
  /** The weapon the panel is about (null: nothing picked or held can hold abilities). */
  view: IItemAbilitiesPanelView | null;
  /** Put a skill in one of the weapon's ability slots, or clear it (null). */
  onSetAbility: (ability_slot: number, skill_id: SkillId | null) => void;
}

function AbilityLine({
  summary,
  muted = false,
  children,
}: {
  summary: IAbilitySummary;
  muted?: boolean;
  children?: ReactNode;
}): ReactElement {
  return (
    <div
      title={summary.description}
      className={cn("flex min-w-0 flex-row items-center gap-2", muted && "opacity-50")}
    >
      <img
        src={summary.icon_path}
        alt=""
        aria-hidden
        draggable={false}
        className="h-6 w-6 shrink-0 rounded-sm bg-black/40 p-0.5 [image-rendering:pixelated]"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-xs font-medium">{summary.display_name}</span>
        <span className="truncate text-[10px] text-muted-foreground">{summary.stats}</span>
      </div>
      {children}
    </div>
  );
}

/**
 * A weapon's abilities: its own (always there), its ability slots with
 * whatever is bound to them, and the abilities of its tree the player has
 * learned — click "Bind" to put one in the first free slot, "Remove" to
 * take one out. Shows the picked-up weapon, else the held one. Like the rest
 * of the menu it is server-authoritative: the bindings ride on the item
 * stack and come back in the `inventoryUpdated` snapshot. On the field, R
 * switches between them (the ability bar above the hotbar).
 */
export default function InventoryAbilitiesPanel({
  view,
  onSetAbility,
}: InventoryAbilitiesPanelProps): ReactElement {
  if (!view) {
    return (
      <InventoryMenuPanel
        title="Abilities"
        description="Hold or pick up a staff or a sword to teach it the abilities you have learned."
      />
    );
  }
  return (
    <InventoryMenuPanel
      title={`${view.item_name} abilities`}
      description={`Holds ${view.slots.length} ${view.tree_name} abilities besides its own. R switches between them.`}
    >
      {view.innate && (
        <AbilityLine summary={view.innate}>
          <span className="shrink-0 text-[10px] text-muted-foreground">Own</span>
        </AbilityLine>
      )}
      <ol aria-label="Ability slots" className="flex flex-col gap-1.5">
        {view.slots.map((slot, index) => (
          <li key={index} className="rounded-md border border-dashed border-gray-400/50 p-1.5">
            {slot ? (
              <AbilityLine summary={slot.summary} muted={!slot.learned}>
                {!slot.learned && (
                  <span className="shrink-0 text-[10px] text-red-700 dark:text-red-300">
                    Not learned
                  </span>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(): void => onSetAbility(index, null)}
                  className="h-6 shrink-0 px-2 text-[11px] hover:cursor-pointer pointer-events-auto"
                >
                  Remove
                </Button>
              </AbilityLine>
            ) : (
              <span className="text-[11px] text-muted-foreground">Empty slot</span>
            )}
          </li>
        ))}
      </ol>
      {view.learned.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <h4 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Learned
          </h4>
          {view.learned.map((entry) => (
            <AbilityLine key={entry.skill_id} summary={entry.summary}>
              <Button
                size="sm"
                disabled={entry.bound || view.first_empty_slot === null}
                title={
                  entry.bound
                    ? "Already bound to this weapon"
                    : view.first_empty_slot === null
                      ? "Every slot is taken — remove one first"
                      : `Bind ${entry.summary.display_name} to the ${view.item_name}`
                }
                onClick={(): void => {
                  if (view.first_empty_slot !== null) {
                    onSetAbility(view.first_empty_slot, entry.skill_id);
                  }
                }}
                className="h-6 shrink-0 px-2 text-[11px] hover:cursor-pointer pointer-events-auto"
              >
                {entry.bound ? "Bound" : "Bind"}
              </Button>
            </AbilityLine>
          ))}
        </div>
      )}
      {view.unlearned.length > 0 && (
        <p className="text-[11px] text-muted-foreground">
          Still to learn in {view.tree_name} (K):{" "}
          {view.unlearned.map((entry) => entry.summary.display_name).join(", ")}.
        </p>
      )}
    </InventoryMenuPanel>
  );
}
