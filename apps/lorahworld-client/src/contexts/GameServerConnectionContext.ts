"use client";

import type GameServerConnection from "@/lib/GameServerConnection";
import { createContext, type RefObject } from "react";
export const GameServerConnectionContext = createContext<RefObject<GameServerConnection | null> | null>(null)
export default GameServerConnectionContext;
