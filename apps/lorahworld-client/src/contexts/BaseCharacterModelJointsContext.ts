"use client";

import type { IPlayerModelShape } from "@lorahworld/common/player";
import { createContext } from "react";

export const BaseCharacterModelJointsContext = createContext<IPlayerModelShape | null>(null);
export default BaseCharacterModelJointsContext;
