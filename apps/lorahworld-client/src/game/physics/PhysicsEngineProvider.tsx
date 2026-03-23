"use client";

import type { IPhysicsEngine } from "@lorahworld/common/physics";
import PhysicsEngineContext from "@/contexts/PhysicsEngineContext";
import useGameLoadingState, {
  useGameLoadingStateDispatch,
} from "@/hooks/useGameLoadingState";
import {
  type PropsWithChildren,
  type ReactElement,
  use,
  useEffect,
  useMemo,
} from "react";

export interface PhysicsEngineProviderProps extends PropsWithChildren {
  physicsEnginePromise: Promise<IPhysicsEngine>;
}

export function PhysicsEngineProvider({
  children,
  physicsEnginePromise,
}: PhysicsEngineProviderProps): ReactElement {
  const physicsEngine: IPhysicsEngine = use(physicsEnginePromise);
  const loading = useGameLoadingState();
  const loadingDispatch = useGameLoadingStateDispatch();
  const engine = useMemo(() => physicsEngine, [physicsEngine]);

  useEffect((): void => {
    if (!loading.physics && engine) {
      loadingDispatch((l) => ({ ...l, physics: true }));
    }
  }, [engine, loading.physics, loadingDispatch]);

  return (
    <PhysicsEngineContext.Provider value={engine}>
      {children}
    </PhysicsEngineContext.Provider>
  );
}

export default PhysicsEngineProvider;
