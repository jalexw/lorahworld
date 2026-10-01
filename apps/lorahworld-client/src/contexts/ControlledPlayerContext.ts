"use client";

import ControlledPlayer from "@/lib/ControlledPlayer";
import { createContext } from "react";

/**
 * The local player's controller, provided by the /game/play page's
 * GameControlledPlayerManager: null until the manager has created it (a
 * selected character and a live connection are needed first) and again once
 * it has been torn down. `undefined` — the default — means there is no
 * manager above the reader at all.
 */
export const ControlledPlayerContext = createContext<
  ControlledPlayer | null | undefined
>(undefined);
export default ControlledPlayerContext;
