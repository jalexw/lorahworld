"use client";

// DEV ONLY variant of ActiveUserUidProvider: supplies the manually-set uid
// from the connect form instead of an authenticated session, and seeds the
// username store. Loaded dynamically (development builds only) by the
// dispatcher in ./active-user-uid-provider.tsx; contains no SchemaVaults auth
// imports.

import ControlledPlayerUserIdContext from "@/contexts/ControlledPlayerUserIdContext";
import type { InsecureDevIdentity } from "@/hooks/useInsecureDevIdentity";
import useMyUsernameStore from "@/hooks/useMyUsernameStore";
import { LoadingPage } from "@schemavaults/ui";
import { useEffect, useEffectEvent, useState, type PropsWithChildren, type ReactElement } from "react";

export interface DevActiveUserUidProviderProps extends PropsWithChildren {
  identity: InsecureDevIdentity;
}

export default function DevActiveUserUidProvider({ identity, children }: DevActiveUserUidProviderProps): ReactElement {
  const [uid, setUid] = useState<string | null>(null);
  // Select just the action so username updates don't re-render this provider.
  const setUsername = useMyUsernameStore((store) => store.setUsername);

  const onUseInsecureDevIdentity = useEffectEvent((devIdentity: InsecureDevIdentity): void => {
    console.warn(
      `[ActiveUserUidProvider] INSECURE DEV UID AUTH: using manually-set uid '${devIdentity.uid}' — skipping login.`,
    );
    // Seed the username store too: nothing else in the connect -> play flow
    // populates it, and useUsername() throws when it is empty.
    setUsername(devIdentity.username);
    setUid(devIdentity.uid);
    return;
  })

  useEffect(() => {
    onUseInsecureDevIdentity(identity);
  }, [identity]);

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
