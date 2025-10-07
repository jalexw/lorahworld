"use client";

import ControlledPlayerContext from "@/contexts/ControlledPlayerContext";
import ControlledPlayer from "@/lib/ControlledPlayer";
import { type RefObject, useContext } from "react";

function useControlledPlayer(): RefObject<ControlledPlayer | null> {
  const player = useContext(ControlledPlayerContext)
  if (!player) {
    throw new Error("Failed to load ref to controlled player instance!")
  }
  return player;
}

export { useControlledPlayer, useControlledPlayer as default}