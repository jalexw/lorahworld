"use client";

// Dispatcher: picks how the game-server socket authenticates and dynamically
// loads only that variant, so the SchemaVaults auth hooks and the insecure dev
// identity hooks never live in the same component (or chunk).

import dynamic from "next/dynamic";
import { LoadingPage } from "@schemavaults/ui";
import useConnectionSettings from "@/hooks/useConnectionSettings";
import useInsecureDevIdentity, { type InsecureDevIdentity } from "@/hooks/useInsecureDevIdentity";
import type { ComponentType, PropsWithChildren, ReactElement } from "react";
import type { DevGameServerConnectionManagerProps } from "./game-server-connection-manager.dev";

// Matches the variants' own gate message, so the chunk-load state is visually
// identical to their pre-ready state.
function ConnectionManagerLoadingFallback(): ReactElement {
  const connectionSettings = useConnectionSettings();
  return (
    <LoadingPage
      message={`Initializing connection to game server '${connectionSettings.game_server_url}'...`}
    />
  );
}

const AuthGameServerConnectionManager = dynamic(
  () => import("./game-server-connection-manager.auth"),
  { ssr: false, loading: ConnectionManagerLoadingFallback },
);

// Build-time inlined NODE_ENV: on production builds the ternary constant-folds
// to the stub and the import() below is dead code, so the dev chunk is never
// referenced, let alone fetched.
const DevGameServerConnectionManager: ComponentType<DevGameServerConnectionManagerProps> =
  process.env.NODE_ENV === "development"
    ? dynamic(() => import("./game-server-connection-manager.dev"), {
        ssr: false,
        loading: ConnectionManagerLoadingFallback,
      })
    : function DevVariantUnavailable(): never {
        // Unreachable: useInsecureDevIdentity() always returns null on
        // production builds (same inlined NODE_ENV check).
        throw new Error(
          "Insecure dev connection variant is not available in production builds.",
        );
      };

export default function GameServerConnectionManager({
  children,
}: PropsWithChildren): ReactElement {
  // Stable per mount: connection settings are hydrated once by
  // GameConnectionSettingsProvider before children render and cannot change
  // while the game layout stays mounted.
  const devIdentity: InsecureDevIdentity | null = useInsecureDevIdentity();

  if (devIdentity) {
    return (
      <DevGameServerConnectionManager identity={devIdentity}>
        {children}
      </DevGameServerConnectionManager>
    );
  }

  return (
    <AuthGameServerConnectionManager>
      {children}
    </AuthGameServerConnectionManager>
  );
}
