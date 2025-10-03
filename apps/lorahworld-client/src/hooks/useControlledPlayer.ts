"use client";

import ControlledPlayerContext from "@/contexts/ControlledPlayerContext";
import type ControlledPlayer from "@/lib/ControlledPlayer";
import { useContext } from "react";

function useControlledPlayer(): ControlledPlayer | null {
  const player = useContext(ControlledPlayerContext);
  if (!player) {
    throw new Error("Not within ControlledPlayerContext render tree!");
  }

  if (!player.current) {
    return null;
  }

  return player.current;
}

export default useControlledPlayer;
