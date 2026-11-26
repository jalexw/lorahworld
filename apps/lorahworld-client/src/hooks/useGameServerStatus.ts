"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  checkGameServerStatus,
  type GameServerStatus,
} from "@/lib/GameServerStatus";

/** {@link GameServerStatus} plus the transient state while a probe runs. */
export type GameServerStatusIndicatorState = GameServerStatus | "checking";

/** Keystrokes in the URL field shouldn't each fire a round of probes. */
const URL_CHANGE_DEBOUNCE_MS = 500;
/** Steady-state re-check cadence, so "updating" flips to "online" on its own. */
const POLL_INTERVAL_MS = 10_000;

export interface UseGameServerStatusResult {
  status: GameServerStatusIndicatorState;
  /** Force an immediate re-check (also resets the polling cadence). */
  refresh: () => void;
}

/**
 * Continuously classify the health of the game server at `game_server_url`
 * by probing its healthcheck endpoints (see lib/GameServerStatus.ts):
 * debounced on URL changes, then re-polled every `pollIntervalMs`
 * ({@link POLL_INTERVAL_MS} unless a page waiting on the server asks for
 * a quicker cadence).
 */
export default function useGameServerStatus(
  game_server_url: string,
  pollIntervalMs: number = POLL_INTERVAL_MS,
): UseGameServerStatusResult {
  const [status, setStatus] =
    useState<GameServerStatusIndicatorState>("checking");
  const [refresh_nonce, setRefreshNonce] = useState<number>(0);
  const last_seen_nonce = useRef<number>(0);

  useEffect(() => {
    let cancelled = false;
    let poll: ReturnType<typeof setInterval> | null = null;

    setStatus("checking");

    const runCheck = async (): Promise<void> => {
      const result: GameServerStatus =
        await checkGameServerStatus(game_server_url);
      if (!cancelled) {
        setStatus(result);
      }
    };

    // A manual refresh should feel immediate; only URL edits are debounced.
    const is_manual_refresh = refresh_nonce !== last_seen_nonce.current;
    last_seen_nonce.current = refresh_nonce;
    const debounce_ms = is_manual_refresh ? 0 : URL_CHANGE_DEBOUNCE_MS;
    const debounce = setTimeout((): void => {
      void runCheck();
      poll = setInterval((): void => void runCheck(), pollIntervalMs);
    }, debounce_ms);

    return (): void => {
      cancelled = true;
      clearTimeout(debounce);
      if (poll !== null) {
        clearInterval(poll);
      }
    };
  }, [game_server_url, refresh_nonce, pollIntervalMs]);

  const refresh = useCallback((): void => {
    setRefreshNonce((nonce) => nonce + 1);
  }, []);

  return { status, refresh };
}
