"use client";

import ConnectionSettingsContext from "@/contexts/ConnectionSettingsContext";
// DEV ONLY variant of ActiveUserUidProvider: supplies the manually-set uid
// from the connect form instead of an authenticated session, and seeds the
// username store. Loaded dynamically (development builds only) by the
// dispatcher in ./active-user-uid-provider.tsx; contains no SchemaVaults auth
// imports.

import ControlledPlayerUserIdContext from "@/contexts/ControlledPlayerUserIdContext";
import useMyUsernameStore from "@/hooks/useMyUsernameStore";
import type { GameServerConnectionSettingsFormData } from "@/lib/GameServerConnectionSettings";
import { LoadingPage } from "@schemavaults/ui";
import { useContext, useEffect, useEffectEvent, useState, type PropsWithChildren, type ReactElement } from "react";

export default function DevActiveUserUidProvider(
  { children }: PropsWithChildren
): ReactElement {
  const [uid, setUid] = useState<string | null>(null);
  const connectionSettings = useContext(ConnectionSettingsContext);

  const onUseConnectionSettingsUpdate = useEffectEvent((settings: GameServerConnectionSettingsFormData): void => {
    console.warn(
      `[ActiveUserUidProvider] INSECURE DEV UID AUTH: using manually-set uid '${settings.uid}' — skipping login.`,
    );
    // Seed the username store too: nothing else in the insecure dev
    // connect -> play flow populates it, and useUsername() throws when it is
    // empty.
    const { username, setUsername } = useMyUsernameStore.getState();
    if (typeof username !== 'string' || username.length === 0) {
      setUsername(`player-${settings.uid.slice(0, 8)}`);
    }
    setUid(settings.uid);
    return;
  })

  useEffect((): void => {
    if (!connectionSettings) {
      return;
    }
    onUseConnectionSettingsUpdate(connectionSettings);
  }, [connectionSettings]);

  if (typeof uid !== 'string') {
    return (
      <LoadingPage message="Loading current user session details..." />
    )
  }

  return (
    <ControlledPlayerUserIdContext.Provider value={uid satisfies string}>
      { children }
    </ControlledPlayerUserIdContext.Provider>
  )
}
