"use client";

import type { ReactElement } from "react";
import useMobsStore from "@/stores/useMobsStore";
import Mob from "./Mob";

/**
 * Renders every mob the server has announced. Subscribes only to the *set*
 * of mob ids (as a joined string, so referential churn from per-tick
 * snapshots never re-renders the list) — each <Mob> tracks its own state
 * through refs in the frame loop.
 */
export default function MobRenderer(): ReactElement {
  const mobIdsKey: string = useMobsStore((state) =>
    Object.keys(state.mobs).sort().join("\n"),
  );
  const mobIds: readonly string[] =
    mobIdsKey.length > 0 ? mobIdsKey.split("\n") : [];

  return (
    <>
      {mobIds.map((mob_id: string) => (
        <Mob key={mob_id} mob_id={mob_id} />
      ))}
    </>
  );
}
