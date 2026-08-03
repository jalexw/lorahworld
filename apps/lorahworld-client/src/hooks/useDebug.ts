"use client";

import useGameServerConnectionSettingsStore from "@/hooks/useGameServerConnectionSettingsStore";

/**
 * Whether debug mode is enabled, as chosen via the "Debug Mode" checkbox in the
 * connection form's Advanced Settings (persisted with the rest of the
 * connection settings).
 */
function useDebug(): boolean {
  return useGameServerConnectionSettingsStore(
    (store) => store.settings?.debug ?? false,
  );
}

export default useDebug;
