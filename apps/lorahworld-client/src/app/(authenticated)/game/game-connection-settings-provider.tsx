"use client";

import { useEffect, useEffectEvent, useState, type PropsWithChildren, type ReactElement } from "react";
import { useRouter } from "next/navigation";
import { useGameLoadingStateDispatch } from "@/hooks/useGameLoadingState";
import {
  type GameServerConnectionSettingsFormData,
  gameServerConnectionSettingsFormSchema
} from "@/lib/GameServerConnectionSettings";
import ConnectionSettingsContext from "@/contexts/ConnectionSettingsContext";
import useGameServerConnectionSettingsStore from "@/hooks/useGameServerConnectionSettingsStore";
import { LoadingPage, useToast } from "@schemavaults/ui";

function GameConnectionSettingsProvider(
  { children }: PropsWithChildren
): ReactElement {
  const router = useRouter();
  const setLoadingState = useGameLoadingStateDispatch();
  const { toast } = useToast();
  const { settings, clearSettings } = useGameServerConnectionSettingsStore()
  const [hydratedSettings, setHydratedSettings] = useState<GameServerConnectionSettingsFormData | null>(null)
  // The persist middleware rehydrates from localStorage asynchronously, so on
  // a hard navigation into /game/* the first render always sees an empty
  // store. Judging the settings before hydration finishes would wipe them and
  // bounce the player back to /connect on every refresh/deep link. (The
  // persist API is absent during SSR, where localStorage does not exist —
  // hence the optional chaining.)
  const [storeHasHydrated, setStoreHasHydrated] = useState<boolean>(() =>
    useGameServerConnectionSettingsStore.persist?.hasHydrated() ?? false
  )

  const onParseValidConnectionSettings = useEffectEvent((validSettings: GameServerConnectionSettingsFormData): void => {
    setHydratedSettings(validSettings)
    setLoadingState(state => ({ ...state, connectionSettings: true }))
    return;
  });

  const onBadServerConnectionSettings = useEffectEvent((message: string): void => {
    if (typeof message === 'string') {
      console.error("Failed to load/parse server connection settings: ", message);
    }
    toast({
      variant: "destructive",
      title: "Failed to load/parse server connection settings!",
      description: message ?? undefined
    });
    clearSettings();
    router.push("/connect");
    return;
  });



  useEffect(() => {
    const persistApi = useGameServerConnectionSettingsStore.persist;
    if (!persistApi) {
      // No persistence available: there is nothing to wait for, so judge the
      // in-memory store as-is.
      setStoreHasHydrated(true);
      return;
    }
    const unsubscribe = persistApi.onFinishHydration((): void => {
      setStoreHasHydrated(true);
    });
    // Hydration may have finished between the initial state read and this
    // effect subscribing, in which case onFinishHydration never fires.
    if (persistApi.hasHydrated()) {
      setStoreHasHydrated(true);
    }
    return unsubscribe;
  }, [])

  useEffect((): void => {
    if (!storeHasHydrated) {
      return;
    }
    // Judge via getState() rather than the render-bound `settings`: during
    // React hydration useSyncExternalStore serves the (empty) server snapshot
    // for the first render, so the subscribed value can lag one render behind
    // the already-hydrated store — and judging that stale undefined would
    // clear freshly persisted settings. `settings` stays in the dependency
    // list purely to re-run the judgment when the store changes.
    const currentSettings = useGameServerConnectionSettingsStore.getState().settings;
    if (!currentSettings) {
      onBadServerConnectionSettings(
        "No settings found in store!"
      );
      return;
    }
    const parsedSettings = gameServerConnectionSettingsFormSchema.safeParse(currentSettings);
    if (!parsedSettings.success) {
      onBadServerConnectionSettings(parsedSettings.error.message);
      return;
    }
    onParseValidConnectionSettings(parsedSettings.data);
    return
  }, [storeHasHydrated, settings])

  if (!hydratedSettings) {
    return (
      <LoadingPage message="Loading game server connection settings..." />
    )
  }

  return (
    <ConnectionSettingsContext.Provider value={hydratedSettings}>
      {children}
    </ConnectionSettingsContext.Provider>
  );
}

export default GameConnectionSettingsProvider;
