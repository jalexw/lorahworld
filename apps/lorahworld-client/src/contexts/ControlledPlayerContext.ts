"use client";

import ControlledPlayer from "@/lib/ControlledPlayer";
import { createContext, type RefObject } from "react";

export const ControlledPlayerContext = createContext<RefObject<ControlledPlayer | null> | null>(null)
export default ControlledPlayerContext;
