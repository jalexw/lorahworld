"use client";

import { useEffect, useState } from "react";
import {
  findCraftingStationsInReach,
  type CraftingStationId,
} from "@lorahworld/common/Crafting";
import useActiveUserUid from "@/hooks/useActiveUserUid";
import { getBlockAtCell } from "@/stores/useBlocksStore";
import usePlayerMovementsStore from "@/stores/usePlayerMovementsStore";

/** How often an open crafting dialog re-reads the stations round the player. */
const STATIONS_IN_REACH_INTERVAL_MS = 250 as const satisfies number;

const NONE: readonly CraftingStationId[] = [];

/**
 * The crafting stations within reach of the local player — the same rule
 * the server checks a craft against (`findCraftingStationsInReach`), read
 * from the loaded blocks. The position changes every frame, so while
 * `active` it polls a few times a second, re-rendering only when the set of
 * stations changes; inactive, it is empty.
 */
export default function useCraftingStationsInReach(
  active: boolean,
): readonly CraftingStationId[] {
  const uid: string = useActiveUserUid();
  const [stations, setStations] = useState<readonly CraftingStationId[]>(NONE);

  useEffect(() => {
    if (!active) {
      setStations(NONE);
      return;
    }
    let current: string = "";
    const poll = (): void => {
      const position = usePlayerMovementsStore.getState().player_positions[uid]?.position;
      const found: CraftingStationId[] = position
        ? findCraftingStationsInReach(position, (cell) => getBlockAtCell(...cell)?.block_type)
        : [];
      const key: string = found.join(",");
      if (key !== current) {
        current = key;
        setStations(found.length > 0 ? found : NONE);
      }
    };
    poll();
    const interval = setInterval(poll, STATIONS_IN_REACH_INTERVAL_MS);
    return (): void => {
      clearInterval(interval);
    };
  }, [active, uid]);

  return stations;
}
