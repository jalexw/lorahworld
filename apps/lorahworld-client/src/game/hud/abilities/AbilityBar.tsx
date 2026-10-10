"use client";

import type { ReactNode } from "react";
import { cn } from "@schemavaults/ui";
import {
  getItemTypeDefinition,
  type IInventoryItem,
} from "@lorahworld/common/Inventory";
import { getSpellDefinition } from "@lorahworld/common/Combat";
import { describeSkillAbility } from "@lorahworld/common/ItemAbilities";
import useInventoryStore from "@/stores/useInventoryStore";
import useSkillsStore from "@/stores/useSkillsStore";
import useItemAbilitySelectionStore from "@/stores/useItemAbilitySelectionStore";
import useAbilityKeyBindings from "@/game/controls/useAbilityKeyBindings";
import useTouchControlsStore from "@/stores/useTouchControlsStore";
import { resolveHeldAbilities } from "@/game/abilities/held-ability";

/**
 * The held weapon's abilities, just above the hotbar: its own ability and
 * each one bound to it, the one left click will use highlighted. Shown for
 * weapons that can be taught abilities (the staves, the sword), or that
 * have more than one thing to do. A bound ability the player has not
 * learned (someone else's staff) shows locked and is skipped by R. A
 * focus's right-click spell (the healing staff's mend) is noted at the end.
 * Clicking an ability (with the mouse free) selects it too.
 */
export default function AbilityBar(): ReactNode {
  useAbilityKeyBindings();
  // Over the hotbar, which is drawn smaller under the touch controls
  const compact: boolean = useTouchControlsStore((state) => state.enabled);
  const item: IInventoryItem | null = useInventoryStore(
    (state) => state.slots[state.selectedSlotIndex] ?? null,
  );
  const skills = useSkillsStore((state) => state.skills);
  const selected = useItemAbilitySelectionStore((state) => state.selected);
  const select = useItemAbilitySelectionStore((state) => state.select);

  const held = resolveHeldAbilities(item, skills, selected);
  if (!held) {
    return null;
  }
  const definition = getItemTypeDefinition(held.item.item_type_id);
  if (!definition.ability_slots && held.options.length < 2) {
    return null;
  }
  const secondary =
    definition.use_action?.kind === "spell" && definition.use_action.secondary_spell_id
      ? getSpellDefinition(definition.use_action.secondary_spell_id)
      : null;
  const emptySlots: number = Math.max(
    0,
    (definition.ability_slots?.count ?? 0) -
      held.options.filter((option) => option.source === "bound").length,
  );

  return (
    <div
      role="toolbar"
      aria-label={`${definition.display_name} abilities`}
      className={cn(
        "absolute left-1/2 -translate-x-1/2",
        compact
          ? "bottom-[max(3.75rem,calc(env(safe-area-inset-bottom)+3rem))] sm:bottom-[max(4rem,calc(env(safe-area-inset-bottom)+3.25rem))]"
          : "bottom-[4.5rem] sm:bottom-[5.25rem]",
        "flex select-none flex-row items-center gap-1 rounded-lg bg-black/30 p-1 backdrop-blur-sm",
      )}
    >
      {held.options.map((option, index) => {
        const summary = describeSkillAbility(option.ability);
        const active: boolean = index === held.index;
        return (
          <button
            key={`${index}:${summary.display_name}`}
            type="button"
            disabled={!option.learned}
            aria-pressed={active}
            title={
              option.learned
                ? summary.display_name
                : `${summary.display_name} — not learned (someone else taught this weapon)`
            }
            onClick={(): void => select(held.item.item_id, index)}
            className={cn(
              "relative flex h-8 flex-row items-center gap-1 rounded-md border px-1.5 text-[11px] font-medium text-white transition-colors",
              active
                ? "border-sky-300 bg-sky-500/30"
                : "border-gray-400/50 bg-black/40 hover:border-gray-200",
              !option.learned && "opacity-40",
            )}
          >
            <img
              src={summary.icon_path}
              alt=""
              aria-hidden
              draggable={false}
              className="h-5 w-5 [image-rendering:pixelated]"
            />
            {active && <span className="hidden sm:inline">{summary.display_name}</span>}
          </button>
        );
      })}
      {Array.from({ length: emptySlots }, (_, index) => (
        <span
          key={`empty:${index}`}
          title="An empty ability slot — bind a learned ability in your inventory (I)"
          className="h-8 w-8 rounded-md border border-dashed border-gray-400/40"
        />
      ))}
      {secondary && (
        <span className="flex h-8 flex-row items-center gap-1 px-1 text-[10px] text-white/80">
          <img
            src={secondary.icon_path}
            alt=""
            aria-hidden
            draggable={false}
            className="h-4 w-4 [image-rendering:pixelated]"
          />
          Right click
        </span>
      )}
      {held.options.filter((option) => option.learned).length > 1 && (
        <span className="px-1 text-[10px] font-semibold text-white/70">R</span>
      )}
    </div>
  );
}
