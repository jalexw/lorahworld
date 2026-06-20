"use client";

import ControlledPlayerUserIdContext from "@/contexts/ControlledPlayerUserIdContext";
import { useAuth, useCurrentUser } from "@schemavaults/auth-react-provider";
import { LoadingPage } from "@schemavaults/ui";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useMemo, useState, type PropsWithChildren, type ReactElement } from "react";

export default function ActiveUserUidProvider({ children }: PropsWithChildren): ReactElement {
  const [uid, setUid] = useState<string | null>(null);
  const currentUser = useCurrentUser();
  const authContext = useAuth();
  const router = useRouter();

  const onNoCurrentUser = useEffectEvent((): void => {
    router.push("/auth/login");
    return;
  })

  const onParseCurrentUserUid = useEffectEvent((userId: string): void => {
    setUid(userId);
    return;
  })

  useEffect(() => {
    if (!authContext.ready) {
      return;
    }

    if (!currentUser || typeof currentUser.uid !== 'string') {
      return onNoCurrentUser();
    }

    const currentUserUid = currentUser.uid;
    onParseCurrentUserUid(currentUserUid);
  }, [authContext, currentUser]);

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
