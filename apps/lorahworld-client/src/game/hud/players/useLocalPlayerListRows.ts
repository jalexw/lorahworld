"use client";

import { useMemo } from "react";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import useServerPlayerListStore from "@/stores/useServerPlayerListStore";
import useJoinedWorldStore from "@/stores/useJoinedWorldStore";
import { buildPlayerListRows, type IPlayerListRow } from "./player-list";

/** The player list's rows as the local player sees them (null before the first list). */
export default function useLocalPlayerListRows(): readonly IPlayerListRow[] | null {
  const uid: string = useActiveUserUid();
  const players = useServerPlayerListStore((state) => state.players);
  const world = useJoinedWorldStore((state) => state.world);
  return useMemo(
    () => (players === null ? null : buildPlayerListRows(players, uid, world)),
    [players, uid, world],
  );
}
