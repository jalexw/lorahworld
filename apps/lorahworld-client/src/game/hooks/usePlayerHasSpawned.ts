"use client";

import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";

/**
 * True once the server has reported an authoritative position for this
 * player — their `playerSpawned` announcement or any later movement
 * broadcast. Until then the client does not know where the player will
 * stand, so nothing should be rendered for them (rather than guessing a
 * position and interpolating to the real one later).
 */
export default function usePlayerHasSpawned(uid: string): boolean {
  return usePlayerMovementsStore((store) =>
    Boolean(store.player_positions[uid]),
  );
}
