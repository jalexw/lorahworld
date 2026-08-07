"use client";
import type { ReactElement } from "react";
import useControlledPlayer from "@/game/hooks/useControlledPlayer";
import usePlayerHasSpawned from "@/game/hooks/usePlayerHasSpawned";
import PlayerRenderer from "./PlayerRenderer";

export default function SinglePlayerRenderer(): ReactElement | null {
  const player = useControlledPlayer();

  // Until the server announces where this player spawned, the client has no
  // position for them — render nothing instead of guessing one. Mounting
  // PlayerRenderer only now also means its spawn fade-in starts on spawn.
  const spawned: boolean = usePlayerHasSpawned(player.uid);
  if (!spawned) {
    return null;
  }

  return <PlayerRenderer player={player} />;
}
