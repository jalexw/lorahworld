"use client";

import ConnectionSettingsContext from "@/contexts/ConnectionSettingsContext";
import type { ConnectionSettingsFormData } from "@/lib/GameServerConnectionSettings";
import { useContext } from "react";

function useConnectionSettings(): ConnectionSettingsFormData {
  const connectionSettings: ConnectionSettingsFormData | null = useContext(ConnectionSettingsContext)
  if (!connectionSettings) {
    throw new Error("Failed to load connection settings from ConnectionSettingsContext!")
  }
  return connectionSettings;
}

export default useConnectionSettings;
