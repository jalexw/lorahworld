"use client";

import type { ReactElement } from "react";
import { useShallow } from "zustand/react/shallow";
import {
  listPlayerStatDefinitions,
  type PlayerStatDefinition,
} from "@lorahworld/common/PlayerStats";
import { getEquipmentStatBonuses } from "@lorahworld/common/Equipment";
import useControlledPlayer from "@/game/hooks/useControlledPlayer";
import { usePlayerEquipment } from "@/game/stores/useEquipmentStore";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import CharacterHeadshot from "@/components/character-headshot";
import InventoryMenuPanel from "./InventoryMenuPanel";

/** How a stat value is printed on the sheet (stats are plain numbers). */
/** A worn piece's bonus beside the earned value, e.g. "+5". */
export function formatEquipmentStatBonus(bonus: number | undefined): string | null {
  return bonus && bonus > 0 ? `+${formatPlayerStatValue(bonus)}` : null;
}

export function formatPlayerStatValue(value: number | undefined): string {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "—";
  }
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/**
 * The character sheet beside the items: whose inventory this is, their
 * health and mana against the (stat-scaled) maximums, and every stat in the
 * shared registry read off the server's per-tick state broadcast — so a
 * stat added to the registry shows up here without touching this panel.
 */
export default function InventoryStatsPanel(): ReactElement {
  const player = useControlledPlayer();
  // Only what the sheet shows, compared shallowly (the store keeps the
  // stats object's identity while the values hold), so the open sheet does
  // not re-render on every tick's broadcast.
  const playerState = usePlayerStatesStore(
    useShallow((state) => {
      const current = state.player_states[player.uid];
      return {
        health: current?.health,
        max_health: current?.max_health,
        mana: current?.mana,
        max_mana: current?.max_mana,
        stats: current?.stats,
      };
    }),
  );
  const stats: readonly PlayerStatDefinition[] = listPlayerStatDefinitions();
  // What the worn armour adds on top of the earned value (combat counts both)
  const bonuses = getEquipmentStatBonuses(usePlayerEquipment(player.uid));

  return (
    <InventoryMenuPanel title="Character" description="Stats">
      <div className="flex flex-row items-center gap-3">
        <CharacterHeadshot
          appearance={player.appearance}
          characterName={player.character_name}
          className="shrink-0 border-gray-400/60 bg-black/40"
        />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="truncate text-sm font-medium">{player.character_name}</p>
          <p className="text-xs text-muted-foreground tabular-nums">
            Health {formatPlayerStatValue(playerState.health)} /{" "}
            {formatPlayerStatValue(playerState.max_health)}
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            Mana {formatPlayerStatValue(playerState.mana)} /{" "}
            {formatPlayerStatValue(playerState.max_mana)}
          </p>
        </div>
      </div>
      <dl className="flex flex-col gap-1.5 text-xs text-muted-foreground">
        {stats.map((stat: PlayerStatDefinition) => {
          const value: number | undefined = playerState.stats?.[stat.stat_id];
          const bonus: string | null = formatEquipmentStatBonus(bonuses[stat.stat_id]);
          return (
            <div
              key={stat.stat_id}
              title={stat.description}
              className="flex flex-row items-center justify-between border-b border-dashed pb-1 last:border-b-0"
            >
              <dt>{stat.display_name}</dt>
              <dd
                className="font-medium tabular-nums text-foreground"
                aria-label={
                  typeof value === "number"
                    ? `${stat.display_name}: ${formatPlayerStatValue(value)}${bonus ? `, ${bonus} from equipment` : ""}`
                    : `${stat.display_name}: not yet available`
                }
              >
                {formatPlayerStatValue(value)}
                {bonus && (
                  <span
                    className="ml-1 text-primary"
                    title={`${bonus} from what you are wearing`}
                  >
                    {bonus}
                  </span>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </InventoryMenuPanel>
  );
}
