"use client";

import { useEffect, useMemo, type ReactElement } from "react";
import { useRouter } from "next/navigation";
import GameExitContext, { type GameExit } from "@/contexts/GameExitContext";
import GamePlayView from "./GamePlayView";

const LOBBY_HREF = "/game/lobby" as const satisfies string;

export default function GamePage(): ReactElement {
  const router = useRouter();

  // Leaving goes back to the lobby (not the index page): the socket stays
  // connected, so the player can pick another character or rejoin without
  // reconnecting to the server.
  const exit: GameExit = useMemo(
    () => ({ leaveGame: (): void => router.push(LOBBY_HREF) }),
    [router],
  );

  useEffect((): void => {
    router.prefetch(LOBBY_HREF);
  }, [router]);

  return (
    <GameExitContext value={exit}>
      <GamePlayView />
    </GameExitContext>
  );
}
