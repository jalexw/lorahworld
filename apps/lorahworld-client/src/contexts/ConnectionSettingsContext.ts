"use client";

import type { GameServerConnectionSettingsFormData } from "@/lib/GameServerConnectionSettings";
import { createContext } from "react";

export const ConnectionSettingsContext = createContext<GameServerConnectionSettingsFormData | null>(null);

export default ConnectionSettingsContext;
