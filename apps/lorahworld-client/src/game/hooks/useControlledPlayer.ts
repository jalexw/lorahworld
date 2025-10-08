"use client";

import ControlledPlayerContext from "@/contexts/ControlledPlayerContext";
import ControlledPlayer from "@/lib/ControlledPlayer";
import { type RefObject, useContext } from "react";

export function useControlledPlayerContext(): RefObject<ControlledPlayer | null> {
  const player = useContext(ControlledPlayerContext)
  if (!player) {
    throw new Error("Failed to load ref to controlled player instance!")
  }
  return player;
}

function useControlledPlayer(): ControlledPlayer {
  const playerRef = useControlledPlayerContext();
  if (!playerRef.current) {
    throw new Error("Controlled player instance is not yet available!")
  }
  return playerRef.current;
}

export { useControlledPlayer, useControlledPlayer as default}