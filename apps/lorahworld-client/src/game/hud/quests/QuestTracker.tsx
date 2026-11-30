"use client";

import { useMemo, type ReactNode } from "react";
import { countIngredientInSlots, type TCraftingIngredient } from "@lorahworld/common/Crafting";
import useQuestLogStore from "@/stores/useQuestLogStore";
import useInventoryStore from "@/stores/useInventoryStore";
import { describeQuestTracker } from "@/game/quests/quest-tracker-view";

/** The most quests the tracker lists; the rest are counted. */
const MAX_TRACKED_QUESTS = 4 as const satisfies number;

/**
 * The quests the player has taken on from the villagers (see
 * @lorahworld/common/Quests), in the top-right column: each one's name,
 * its objective and how far along it is — gold once it is done, with who
 * to take it back to. Nothing while there are none.
 */
export function QuestTracker(): ReactNode {
  const log = useQuestLogStore((state) => state.log);
  const slots = useInventoryStore((state) => state.slots);
  const rows = useMemo(
    () => describeQuestTracker(log, (ingredient: TCraftingIngredient) => countIngredientInSlots(slots, ingredient)),
    [log, slots],
  );
  if (rows.length === 0) {
    return null;
  }
  const shown = rows.slice(0, MAX_TRACKED_QUESTS);
  return (
    <section
      aria-label="Quests"
      className="w-56 rounded bg-black/55 px-3 py-2 text-white pointer-events-none select-none"
    >
      <h2 className="font-display text-xs font-bold uppercase tracking-widest text-primary">Quests</h2>
      <ul className="mt-1 flex flex-col gap-1.5">
        {shown.map((row) => (
          <li key={row.quest_id} className="flex flex-col gap-0.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className={row.ready ? "text-xs font-semibold text-amber-300" : "text-xs font-semibold"}>
                {row.title}
              </span>
              <span className={row.ready ? "text-[11px] text-amber-300" : "text-[11px] text-white/75"}>
                {row.progress_label}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={row.objective}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(row.fraction * 100)}
              className="h-1 w-full overflow-hidden rounded-full bg-white/15"
            >
              <div
                className={row.ready ? "h-full rounded-full bg-amber-400" : "h-full rounded-full bg-primary"}
                style={{ width: `${row.fraction * 100}%` }}
              />
            </div>
            <span className="text-[11px] leading-tight text-white/70">
              {row.ready ? row.hint : row.objective}
            </span>
          </li>
        ))}
      </ul>
      {rows.length > shown.length && (
        <p className="mt-1 text-[11px] text-white/60">and {rows.length - shown.length} more…</p>
      )}
    </section>
  );
}

export default QuestTracker;
