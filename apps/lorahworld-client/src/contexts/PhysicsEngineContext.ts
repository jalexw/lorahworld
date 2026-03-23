"use client";

import type { IPhysicsEngine } from "@lorahworld/common/physics";
import { createContext } from "react";

export const PhysicsEngineContext = createContext<IPhysicsEngine | null>(null);
export default PhysicsEngineContext;
