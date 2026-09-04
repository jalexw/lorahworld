"use client";

import type { ReactElement } from "react";
import useControlledPlayer from "@/game/hooks/useControlledPlayer";
import CharacterHeadshot from "@/components/character-headshot";
import InventoryMenuPanel from "./InventoryMenuPanel";

/** Rows the stats sheet will fill in once player stats exist. */
const PLACEHOLDER_STAT_LABELS: readonly string[] = [
  "Level",
  "Strength",
  "Defence",
  "Magic",
];

/**
 * Placeholder for the character stats sheet that will sit beside the items.
 * For now it shows whose inventory this is and a few empty rows, so the
 * menu's multi-panel layout is already in place when real stats arrive.
 */
export default function InventoryStatsPanel(): ReactElement {
  const player = useControlledPlayer();

  return (
    <InventoryMenuPanel title="Character" description="Stats coming soon">
      <div className="flex flex-row items-center gap-3">
        <CharacterHeadshot
          appearance={player.appearance}
          characterName={player.character_name}
          className="shrink-0 border-gray-400/60 bg-black/40"
        />
        <p className="truncate text-sm font-medium">{player.character_name}</p>
      </div>
      <dl className="flex flex-col gap-1.5 text-xs text-muted-foreground">
        {PLACEHOLDER_STAT_LABELS.map((label) => (
          <div
            key={label}
            className="flex flex-row items-center justify-between border-b border-dashed pb-1 last:border-b-0"
          >
            <dt>{label}</dt>
            <dd aria-label={`${label}: not yet available`}>—</dd>
          </div>
        ))}
      </dl>
    </InventoryMenuPanel>
  );
}
