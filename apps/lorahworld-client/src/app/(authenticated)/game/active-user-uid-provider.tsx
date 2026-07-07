"use client";

// Dispatcher: picks the identity source for the controlled player's uid and
// dynamically loads only that variant, so the SchemaVaults auth hooks and the
// insecure dev identity hooks never live in the same component (or chunk).

import dynamic from "next/dynamic";
import { LoadingPage } from "@schemavaults/ui";
import useInsecureDevIdentity, { type InsecureDevIdentity } from "@/hooks/useInsecureDevIdentity";
import type { ComponentType, PropsWithChildren, ReactElement } from "react";
import type { DevActiveUserUidProviderProps } from "./active-user-uid-provider.dev";

// Matches the variants' own gate message, so the chunk-load state is visually
// identical to their pre-ready state.
function UidProviderLoadingFallback(): ReactElement {
  return <LoadingPage message="Loading current user session details..." />;
}

const AuthActiveUserUidProvider = dynamic(
  () => import("./active-user-uid-provider.auth"),
  { ssr: false, loading: UidProviderLoadingFallback },
);

// Build-time inlined NODE_ENV: on production builds the ternary constant-folds
// to the stub and the import() below is dead code, so the dev chunk is never
// referenced, let alone fetched.
const DevActiveUserUidProvider: ComponentType<DevActiveUserUidProviderProps> =
  process.env.NODE_ENV === "development"
    ? dynamic(() => import("./active-user-uid-provider.dev"), {
        ssr: false,
        loading: UidProviderLoadingFallback,
      })
    : function DevVariantUnavailable(): never {
        // Unreachable: useInsecureDevIdentity() always returns null on
        // production builds (same inlined NODE_ENV check).
        throw new Error(
          "Insecure dev identity variant is not available in production builds.",
        );
      };

export default function ActiveUserUidProvider({ children }: PropsWithChildren): ReactElement {
  // Stable per mount: connection settings are hydrated once by
  // GameConnectionSettingsProvider before children render and cannot change
  // while the game layout stays mounted.
  const devIdentity: InsecureDevIdentity | null = useInsecureDevIdentity();

  if (devIdentity) {
    return (
      <DevActiveUserUidProvider identity={devIdentity}>
        {children}
      </DevActiveUserUidProvider>
    );
  }

  return <AuthActiveUserUidProvider>{children}</AuthActiveUserUidProvider>;
}
