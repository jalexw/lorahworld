"use client";
import type { ReactElement } from "react";
import useControlledPlayer from "@/game/hooks/useControlledPlayer";
import PlayerRenderer from "./PlayerRenderer";

export default function SinglePlayerRenderer(): ReactElement {
  const player = useControlledPlayer();

  return <PlayerRenderer player={player} />;
}
