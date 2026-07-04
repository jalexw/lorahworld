"use client";

import ControlledPlayerUserIdContext from "@/contexts/ControlledPlayerUserIdContext";
import useInsecureDevIdentity, { type InsecureDevIdentity } from "@/hooks/useInsecureDevIdentity";
import useMyUsernameStore from "@/hooks/useMyUsernameStore";
import { useAuth, useCurrentUser } from "@schemavaults/auth-react-provider";
import { LoadingPage } from "@schemavaults/ui";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useMemo, useState, type PropsWithChildren, type ReactElement } from "react";

export default function ActiveUserUidProvider({ children }: PropsWithChildren): ReactElement {
  const [uid, setUid] = useState<string | null>(null);
  const currentUser = useCurrentUser();
  const authContext = useAuth();
  const devIdentity = useInsecureDevIdentity();
  // Select just the action so username updates don't re-render this provider.
  const setUsername = useMyUsernameStore((store) => store.setUsername);
  const router = useRouter();

  const onNoCurrentUser = useEffectEvent((): void => {
    router.push("/auth/login");
    return;
  })

  const onParseCurrentUserUid = useEffectEvent((userId: string): void => {
    setUid(userId);
    return;
  })

  const onUseInsecureDevIdentity = useEffectEvent((identity: InsecureDevIdentity): void => {
    console.warn(
      `[ActiveUserUidProvider] INSECURE DEV UID AUTH: using manually-set uid '${identity.uid}' — skipping login.`,
    );
    // Seed the username store too: nothing else in the connect -> play flow
    // populates it, and useUsername() throws when it is empty.
    setUsername(identity.username);
    setUid(identity.uid);
    return;
  })

  useEffect(() => {
    if (devIdentity) {
      // Insecure dev mode never depends on the auth context (there is no
      // reachable auth server in local dev) and must not redirect to login.
      return onUseInsecureDevIdentity(devIdentity);
    }

    if (!authContext.ready) {
      return;
    }

    if (!currentUser || typeof currentUser.uid !== 'string') {
      return onNoCurrentUser();
    }

    const currentUserUid = currentUser.uid;
    onParseCurrentUserUid(currentUserUid);
  }, [authContext, currentUser, devIdentity]);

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
