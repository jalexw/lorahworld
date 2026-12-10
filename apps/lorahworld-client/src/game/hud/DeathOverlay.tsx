"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@schemavaults/ui";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useGameServerConfigStore from "@/hooks/useGameServerConfigStore";
import { usePlayerIsDead } from "@/game/hooks/usePlayerAlive";
import usePlayerHasSpawned from "@/game/hooks/usePlayerHasSpawned";
import usePlayerSpawnDetailsStore from "@/stores/usePlayerSpawnDetailsStore";
import usePlayerStatesStore from "@/stores/usePlayerStatesStore";
import useLatestServerTick from "@/game/hooks/useLatestServerTick";
import {
  formatRespawnCountdown,
  getRespawnCountdown,
  type RespawnCountdown,
} from "./respawn-countdown";

/**
 * How often the countdown re-reads the latest server tick. The tick arrives
 * with every state broadcast (40/s); the timer only displays whole seconds,
 * so polling a few times a second keeps it honest without subscribing the
 * overlay to every broadcast.
 */
const COUNTDOWN_POLL_INTERVAL_MS = 100;

/** How long the overlay takes to fade in on death (and out on respawn). */
const DEATH_OVERLAY_FADE_MS = 1000;

interface RespawnTimerProps {
  uid: string;
}

/** The world's clock, else the tick of the player's state as last sent. */
function currentServerTick(readLatestServerTick: () => number | null, uid: string): number | null {
  return (
    readLatestServerTick() ??
    usePlayerStatesStore.getState().player_states[uid]?.server_tick ??
    null
  );
}

/**
 * "Respawning in N seconds", ticking down to the player's scheduled respawn.
 * The spawn tick comes from the per-tick `playerSpawnScheduled` announcement
 * and "now" from the world's latest `timeSync` (the player's own state is
 * sent only when it changes, and a dead player's does not), read on an
 * interval so only the displayed second re-renders. Until the server has
 * scheduled the respawn (the tick after death) it shows a holding line
 * instead.
 */
function RespawnTimer({ uid }: RespawnTimerProps): ReactNode {
  // The tickrate comes from the server config the HUD already fetched
  // (PlayerInfoPanel subscribes to the announcement); read the store rather
  // than re-query it on every death.
  const tickrate: number | null = useGameServerConfigStore(
    (store) => store.gameConfig?.tickrate ?? null,
  );
  const spawnTick: number | null = usePlayerSpawnDetailsStore(
    (store) => store.player_spawn_details[uid]?.spawn_time ?? null,
  );
  const readLatestServerTick = useLatestServerTick();
  const [countdown, setCountdown] = useState<RespawnCountdown>(() =>
    getRespawnCountdown({
      spawn_tick: spawnTick,
      server_tick: currentServerTick(readLatestServerTick, uid),
      tickrate,
    }),
  );

  useEffect(() => {
    function refresh(): void {
      const next: RespawnCountdown = getRespawnCountdown({
        spawn_tick: spawnTick,
        server_tick: currentServerTick(readLatestServerTick, uid),
        tickrate,
      });
      setCountdown((previous: RespawnCountdown) =>
        previous.scheduled === next.scheduled &&
        previous.seconds_remaining === next.seconds_remaining
          ? previous
          : next,
      );
    }
    refresh();
    const interval = setInterval(refresh, COUNTDOWN_POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [uid, spawnTick, tickrate, readLatestServerTick]);

  return (
    <p
      className={cn(
        "text-lg font-medium tabular-nums text-red-100/90 drop-shadow-md",
        !countdown.scheduled && "animate-pulse",
      )}
    >
      {formatRespawnCountdown(countdown)}
    </p>
  );
}

/**
 * Full-screen death screen for the controlled player: a dark red wash that
 * fades in over the world when the server reports them at zero health, a
 * clear "You died" message, and a countdown to their scheduled respawn. It
 * fades back out once the respawn lands and their health is restored.
 *
 * The overlay is gated on the player having spawned in the current world so
 * a stale state entry from before a world swap can never show it.
 */
export default function DeathOverlay(): ReactNode {
  const uid: string = useActiveUserUid();
  const spawned: boolean = usePlayerHasSpawned(uid);
  const dead: boolean = usePlayerIsDead(uid) && spawned;

  return (
    <div
      role="status"
      aria-live="assertive"
      aria-hidden={!dead}
      className={cn(
        "pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3",
        "select-none transition-opacity ease-out",
        dead ? "opacity-100" : "opacity-0",
      )}
      style={{
        transitionDuration: `${DEATH_OVERLAY_FADE_MS}ms`,
        background:
          "radial-gradient(ellipse at center, rgba(60, 0, 0, 0.55) 0%, rgba(20, 0, 0, 0.85) 100%)",
      }}
    >
      {dead && (
        <>
          <h2 className="font-display text-5xl font-extrabold uppercase tracking-widest text-red-500 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] sm:text-6xl">
            You died
          </h2>
          <RespawnTimer uid={uid} />
        </>
      )}
    </div>
  );
}
