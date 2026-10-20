"use client";

import type { ReactElement } from "react";
import { cn } from "@schemavaults/ui";
import { useShallow } from "zustand/react/shallow";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import CharacterHeadshot from "@/components/character-headshot";
import useControlledPlayer from "@/game/hooks/useControlledPlayer";
import type ControlledPlayer from "@/lib/ControlledPlayer";
import useGameServerConfig from "@/hooks/useGameServerConfig";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import useTouchControlsStore from "@/stores/useTouchControlsStore";
import { getHealthBarFill, type HealthBarFill } from "./health-bar";
import { getManaBarFill, type ManaBarFill } from "./mana-bar";
import BreathBar from "./BreathBar";
import StaminaBar from "./StaminaBar";
import StatusEffectBar from "./status-effects/StatusEffectBar";

interface HealthBarProps {
  /** Current health, or null before the first playerStateUpdated event. */
  health: number | null;
  /** Maximum health, or null until the server config has been announced. */
  maxHealth: number | null;
  /** Health still owed by eaten food, or null/undefined when nothing is mending. */
  regenRemaining?: number | null;
}

function HealthBar({
  health,
  maxHealth,
  regenRemaining,
}: HealthBarProps): ReactElement {
  const mending: boolean = (regenRemaining ?? 0) > 0;
  // "42 / 100", or null while either number is still unknown.
  const label: string | null =
    health !== null && maxHealth !== null
      ? `${Math.round(health)} / ${maxHealth}`
      : null;
  const fill: HealthBarFill | null =
    health !== null && maxHealth !== null
      ? getHealthBarFill(health, maxHealth, regenRemaining ?? 0)
      : null;

  return (
    <div className="flex flex-col gap-0.5">
      <div
        role="progressbar"
        aria-label="Health"
        aria-valuemin={0}
        aria-valuemax={maxHealth ?? undefined}
        aria-valuenow={health ?? undefined}
        aria-valuetext={
          label ? (mending ? `${label}, mending` : label) : undefined
        }
        className={cn(
          "relative h-3 w-40 overflow-hidden rounded-full",
          "border border-gray-400/60 bg-black/40",
        )}
      >
        {/* Ghost of where the food still being digested will take the bar */}
        {fill && mending && (
          <div
            aria-hidden
            className="absolute inset-y-0 left-0 animate-pulse rounded-full bg-green-300/40 transition-[width] duration-200"
            style={{ width: `${fill.regenFraction * 100}%` }}
          />
        )}
        {fill && (
          <div
            className={cn(
              "relative h-full rounded-full transition-[width] duration-200",
              fill.colorClassName,
            )}
            style={{ width: `${fill.fraction * 100}%` }}
          />
        )}
      </div>
      <p className="text-[10px] leading-none text-white/80">
        {label ?? "—"}
        {mending && (
          <span className="ml-1 text-green-300" title="Food is mending you">
            +
          </span>
        )}
      </p>
    </div>
  );
}

interface ManaBarProps {
  /** Current mana, or null before the first playerStateUpdated event. */
  mana: number | null;
  /** Maximum mana, or null until the server config has been announced. */
  maxMana: number | null;
}

function ManaBar({ mana, maxMana }: ManaBarProps): ReactElement {
  const label: string | null =
    mana !== null && maxMana !== null
      ? `${Math.round(mana)} / ${maxMana}`
      : null;
  const fill: ManaBarFill | null =
    mana !== null && maxMana !== null ? getManaBarFill(mana, maxMana) : null;

  return (
    <div className="flex flex-col gap-0.5">
      <div
        role="progressbar"
        aria-label="Mana"
        aria-valuemin={0}
        aria-valuemax={maxMana ?? undefined}
        aria-valuenow={mana ?? undefined}
        aria-valuetext={label ?? undefined}
        className={cn(
          "h-2 w-40 overflow-hidden rounded-full",
          "border border-gray-400/60 bg-black/40",
        )}
      >
        {fill && (
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-200",
              fill.colorClassName,
            )}
            style={{ width: `${fill.fraction * 100}%` }}
          />
        )}
      </div>
    </div>
  );
}

/**
 * The controlled player's identity card in the bottom-left corner of the HUD:
 * their character's headshot, name, and current health, mana and stamina,
 * with the status effects on them (haste, a barrier…) in a row along the
 * card's open edge — above it in the corner, so the bars never move as
 * effects come and go. With the touch controls on it moves to the top-left
 * corner, out from under the movement stick, and the effects go below.
 */
export function PlayerInfoPanel(): ReactElement {
  const player: ControlledPlayer = useControlledPlayer();
  const config: LorahworldServerConfig | null = useGameServerConfig();
  const touch: boolean = useTouchControlsStore((state) => state.enabled);
  // Broadcast every tick for every player in the world, so this is only
  // briefly null right after joining. The store rebuilds the player's entry
  // on every broadcast, so select just the values drawn here, rounded to
  // what the bars can show (compared shallowly): the panel re-renders when a
  // shown number changes — not on every tick of mending, mana refilling or
  // drowning, which change them a little on every broadcast.
  const playerState = usePlayerStatesStore(
    useShallow((state) => {
      const current = state.player_states[player.uid];
      const shown = (value: number | undefined): number | undefined =>
        value === undefined ? undefined : Math.round(value);
      return {
        health: shown(current?.health),
        max_health: current?.max_health,
        mana: shown(current?.mana),
        max_mana: current?.max_mana,
        // Up, so the last sliver still owed shows as mending
        health_regen_remaining:
          current?.health_regen_remaining === undefined
            ? undefined
            : Math.ceil(current.health_regen_remaining),
      };
    }),
  );

  return (
    <section
      aria-label="Player info"
      className={cn(
        // Sits above the centered hotbar on viewports too narrow to fit both
        // side by side; the touch controls' stick takes that corner instead.
        touch
          ? "absolute left-[max(0.75rem,env(safe-area-inset-left))] top-[max(0.75rem,env(safe-area-inset-top))]"
          : "absolute bottom-20 left-3 lg:bottom-3",
        // The effects row grows away from the anchored corner
        touch ? "flex-col" : "flex-col-reverse",
        "flex gap-1.5 rounded-lg bg-black/30 p-2 backdrop-blur-sm",
      )}
    >
      <div className="flex flex-row items-center gap-2">
        <CharacterHeadshot
          appearance={player.appearance}
          characterName={player.character_name}
          className="border-gray-400/60 bg-black/40"
        />
        <div className="flex flex-col gap-1">
          <p className="max-w-40 truncate text-sm font-semibold text-white drop-shadow">
            {player.character_name}
          </p>
          {/* The maximums ride on the state broadcast (Stamina scales max
              health per player); the config's values only fill in until the
              first broadcast lands */}
          <HealthBar
            health={playerState.health ?? null}
            maxHealth={playerState.max_health ?? config?.max_health ?? null}
            regenRemaining={playerState.health_regen_remaining ?? null}
          />
          <ManaBar
            mana={playerState.mana ?? null}
            maxMana={playerState.max_mana ?? config?.max_mana ?? null}
          />
          <StaminaBar uid={player.uid} />
          <BreathBar uid={player.uid} />
        </div>
      </div>
      <StatusEffectBar uid={player.uid} />
    </section>
  );
}

export default PlayerInfoPanel;
