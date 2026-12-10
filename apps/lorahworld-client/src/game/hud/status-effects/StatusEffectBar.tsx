"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@schemavaults/ui";
import useGameServerConfigStore from "@/hooks/useGameServerConfigStore";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import useLatestServerTick from "@/game/hooks/useLatestServerTick";
import {
  buildStatusEffectChips,
  getStatusEffectChipsKey,
  type IStatusEffectChip,
} from "./status-effect-bar";

/**
 * How often the bar re-reads the latest server tick. The tick arrives with
 * every state broadcast (40/s) but the bar only shows whole seconds, so a
 * few reads a second keep it honest without re-rendering on every tick.
 */
const STATUS_EFFECT_POLL_INTERVAL_MS = 250;

interface StatusEffectBarProps {
  /** Whose effects to show (the controlled player's). */
  uid: string;
}

function StatusEffectChip({ chip }: { chip: IStatusEffectChip }): ReactNode {
  return (
    <li
      title={chip.title}
      aria-label={chip.label}
      className="flex w-8 flex-col items-center gap-0.5"
    >
      <div
        className={cn(
          "relative h-8 w-8 rounded border border-gray-400/60 bg-black/40 p-0.5",
          chip.expiring && "animate-pulse",
        )}
      >
        <img
          src={chip.icon_path}
          alt=""
          aria-hidden
          draggable={false}
          className="h-full w-full select-none object-contain [image-rendering:pixelated]"
        />
        {chip.amount_label && (
          <span
            aria-hidden
            className="absolute -right-1 -top-1 rounded bg-sky-700/90 px-0.5 text-[9px] font-bold leading-tight tabular-nums text-white"
          >
            {chip.amount_label}
          </span>
        )}
      </div>
      {chip.time_label && (
        <span
          aria-hidden
          className={cn(
            "text-[10px] leading-none tabular-nums",
            chip.expiring ? "text-amber-200" : "text-white/80",
          )}
        >
          {chip.time_label}
        </span>
      )}
    </li>
  );
}

/**
 * The local player's active status effects, under their health and mana:
 * each effect's icon (its name on hover), the seconds it has left and, for
 * a barrier, the damage it can still absorb. Subscribes only to the effect
 * list (whose identity the store keeps while it is unchanged) and reads the
 * server tick on an interval, so it re-renders when a shown second changes
 * rather than on every broadcast; the tick is the world's (its time sync).
 * Renders nothing with no effect on.
 */
export function StatusEffectBar({ uid }: StatusEffectBarProps): ReactNode {
  const effects = usePlayerStatesStore((state) => state.player_states[uid]?.status_effects);
  const tickrate: number | null = useGameServerConfigStore(
    (store) => store.gameConfig?.tickrate ?? null,
  );
  const [chips, setChips] = useState<readonly IStatusEffectChip[]>([]);
  const readLatestServerTick = useLatestServerTick();

  useEffect(() => {
    let shown: string | null = null;
    function refresh(): void {
      const next: IStatusEffectChip[] = buildStatusEffectChips({
        effects,
        // The world's clock, else the player state's tick (sent only when
        // the state changes, so no clock of its own)
        server_tick:
          readLatestServerTick() ??
          usePlayerStatesStore.getState().player_states[uid]?.server_tick ??
          null,
        tickrate,
      });
      const key: string = getStatusEffectChipsKey(next);
      if (key !== shown) {
        shown = key;
        setChips(next);
      }
    }
    refresh();
    if (!effects || effects.length === 0) {
      return;
    }
    const interval = setInterval(refresh, STATUS_EFFECT_POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [uid, effects, tickrate, readLatestServerTick]);

  if (chips.length === 0) {
    return null;
  }
  return (
    <ul aria-label="Status effects" className="flex max-w-56 flex-row flex-wrap gap-1">
      {chips.map((chip) => (
        <StatusEffectChip key={chip.effect_id} chip={chip} />
      ))}
    </ul>
  );
}

export default StatusEffectBar;
