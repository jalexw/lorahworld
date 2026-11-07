"use client";

import { useEffect, type ReactNode } from "react";
import { scheduleIdleTask } from "@/lib/scheduleIdleTask";
import { prefetchGameCode } from "@/lib/prefetchGameCode";

/** Ms the prefetch waits at most for an idle moment. */
const PREFETCH_IDLE_TIMEOUT_MS = 2000 as const satisfies number;

/**
 * Once connected to a server — in the lobby, the welcome flow, the
 * characters page — fetches the game's code at an idle moment
 * (`lib/prefetchGameCode.ts`), so joining a world does not wait for it.
 */
export default function GameCodePrefetcher(): ReactNode {
  useEffect(() => scheduleIdleTask(() => void prefetchGameCode(), PREFETCH_IDLE_TIMEOUT_MS), []);
  return null;
}
