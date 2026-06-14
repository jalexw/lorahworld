"use client";

import ConnectionSettingsContext from "@/contexts/ConnectionSettingsContext";
import type { GameServerConnectionSettingsFormData } from "@/lib/GameServerConnectionSettings";
import { useContext } from "react";

function useConnectionSettings(): GameServerConnectionSettingsFormData {
  const connectionSettings: GameServerConnectionSettingsFormData | null = useContext(ConnectionSettingsContext)
  if (!connectionSettings) {
    throw new Error("Failed to load connection settings from ConnectionSettingsContext!")
  }
  return connectionSettings;
}

export default useConnectionSettings;
