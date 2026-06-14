"use client";

import { useEffect, useEffectEvent, useMemo, useState, type PropsWithChildren, type ReactElement } from "react";
import { useRouter } from "next/navigation";
import { useGameLoadingStateDispatch } from "@/hooks/useGameLoadingState";
import { type GameServerConnectionSettingsFormData, gameServerConnectionSettingsFormSchema } from "@/lib/GameServerConnectionSettings";
import ConnectionSettingsContext from "@/contexts/ConnectionSettingsContext";
import useGameServerConnectionSettingsStore from "@/hooks/useGameServerConnectionSettingsStore";
import { LoadingPage, useToast } from "@schemavaults/ui";



function GameConnectionSettingsProvider({ children }: PropsWithChildren): ReactElement {
  const router = useRouter();
  const setLoadingState = useGameLoadingStateDispatch();
  const { toast } = useToast();
  const { settings, clearSettings } = useGameServerConnectionSettingsStore()
  const [hydratedSettings, setHydratedSettings] = useState<GameServerConnectionSettingsFormData | null>(null)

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



  useEffect((): void => {
    if (!settings) {
      onBadServerConnectionSettings(
        "No settings found in store!"
      );
      return;
    }
    const parsedSettings = gameServerConnectionSettingsFormSchema.safeParse(settings);
    if (!parsedSettings.success) {
      onBadServerConnectionSettings(parsedSettings.error.message);
      return;
    }
    onParseValidConnectionSettings(parsedSettings.data);
    return
  }, [settings])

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
