"use client";

import { ServerTimeSyncStoreContext } from "@/contexts/ServerTimeSyncStoreContext";
import useHandleWorldTimeSyncEvent from "@/game/hooks/useHandleWorldTimeSyncEvent";
import useDebug from "@/hooks/useDebug";
import usePhysicsEngine from "@/hooks/usePhysicsEngine";
import TimeSyncEventsStore from "@/lib/TimeSyncEventsStore";
import useWorldAtmosphereStore from "@/stores/useWorldAtmosphereStore";
import useWorldBuildingStore from "@/stores/useWorldBuildingStore";
import type { WorldTimeSyncEvent } from "@lorahworld/common/SocketEvents";
import {
  useCallback,
  useRef,
  type PropsWithChildren,
  type ReactElement,
} from "react";

const VERBOSE_TIME_SYNC_EVENTS_HANDLING = false as const satisfies boolean;

export default function TimeSyncProvider({
  children,
}: PropsWithChildren): ReactElement {
  const debug: boolean = useDebug();
  const physicsEngine = usePhysicsEngine();
  const storeRef = useRef<TimeSyncEventsStore | null>(null);

  const onTimeSyncEvent = useCallback(
    (e: WorldTimeSyncEvent): void => {
      if (!storeRef.current) {
        storeRef.current = new TimeSyncEventsStore();
      }
      if (debug && VERBOSE_TIME_SYNC_EVENTS_HANDLING) {
        console.log(
          "[TimeSyncProvider] Received time synchronization event: ",
          e,
        );
      }
      storeRef.current.storeEvent(e);
      // Mirror the world's atmosphere + weather for subscribers that react
      // to changes (HUD, the debug handle); a no-op while they stay the same
      useWorldAtmosphereStore.getState().syncFromServer({
        world: e.world,
        atmosphere: e.atmosphere,
        weather: e.weather,
      });
      // ...and whether players may build, for the block controls
      useWorldBuildingStore.getState().syncFromServer(e.building);
      // The sync also carries the world's movement friction: hand it to the
      // prediction engine so the client simulates with the values the
      // server does (fresh on join, after a world swap, or after a retune)
      const friction = physicsEngine.getMovementFriction();
      if (
        friction.ground_friction !== e.ground_friction ||
        friction.air_friction !== e.air_friction
      ) {
        physicsEngine.setMovementFriction({
          ground_friction: e.ground_friction,
          air_friction: e.air_friction,
        });
      }
      return;
    },
    [physicsEngine],
  );

  useHandleWorldTimeSyncEvent(onTimeSyncEvent);

  return (
    <ServerTimeSyncStoreContext.Provider value={storeRef}>
      {children}
    </ServerTimeSyncStoreContext.Provider>
  );
}
