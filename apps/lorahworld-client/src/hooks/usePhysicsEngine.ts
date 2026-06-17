"use client";

import type { IPhysicsEngine } from "@lorahworld/common/physics";
import PhysicsEngineContext from "@/contexts/PhysicsEngineContext";
import { useContext } from "react";

export default function usePhysicsEngine(): IPhysicsEngine {
  const physicsEngine = useContext(PhysicsEngineContext);
  if (!physicsEngine) {
    throw new Error(
      "usePhysicsEngine does not appear to be within PhysicsEngineContext.Provider render tree!",
    );
  }
  return physicsEngine;
}
