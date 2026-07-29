// setup-insecure-dev-auth-middleware.ts
//
// DEV/TEST ONLY Socket.IO connection middleware installed instead of the real
// auth middleware when DANGEROUSLY_ALLOW_INSECURE_UID_AUTH=true. It trusts a
// self-declared uid from the handshake `auth` payload — no access token is
// validated — so a developer or test harness can pick any UUID and play
// without a reachable SchemaVaults auth server. Guarded so it can never run
// outside the 'development' and 'test' environments.

import { error, warn, verbose } from "@/utils/logger";
import type LorahworldServer from "@/lorahworld-server";
import type { SchemaVaultsAppEnvironment } from "@schemavaults/auth-server-sdk";
import { z } from "zod";

const insecureDevUidSchema = z.string().uuid();

export interface ISetupInsecureDevAuthMiddlewareOpts {
  server: LorahworldServer;
  environment: SchemaVaultsAppEnvironment;
}

/** Read the raw self-declared uid from the handshake `auth.uid`. */
function extractUid(handshakeAuth: unknown): unknown {
  if (
    handshakeAuth &&
    typeof handshakeAuth === "object" &&
    "uid" in handshakeAuth
  ) {
    return (handshakeAuth as { uid: unknown }).uid;
  }
  return undefined;
}

export default function setupInsecureDevAuthMiddleware({
  server,
  environment,
}: ISetupInsecureDevAuthMiddlewareOpts): void {
  // Defense in depth: config.ts already refuses to enable the flag outside
  // development/test, but this middleware must never be installable there
  // either. Mirrors parseInsecureUidAuthFlag: the app environment is
  // authoritative, and NODE_ENV=production is only refused for 'development'
  // (test deployments may run the compiled production binary).
  if (environment !== "development" && environment !== "test") {
    throw new Error(
      `Refusing to set up insecure dev auth middleware in the '${environment}' environment; it is only allowed in 'development' and 'test'.`,
    );
  }
  if (environment === "development" && process.env.NODE_ENV === "production") {
    throw new Error(
      "Refusing to set up insecure dev auth middleware with NODE_ENV=production in the 'development' environment.",
    );
  }

  verbose("Setting up INSECURE dev Socket.IO auth middleware...");
  warn(
    [
      "!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!",
      "!!! DANGEROUSLY_ALLOW_INSECURE_UID_AUTH is enabled: sockets are    !!!",
      "!!! trusted to self-declare their uid. NO ACCESS TOKENS ARE       !!!",
      "!!! VALIDATED. Never run this outside development/test            !!!",
      "!!! environments.                                                 !!!",
      "!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!",
    ].join("\n"),
  );

  server.use((socket, next) => {
    const parsed = insecureDevUidSchema.safeParse(
      extractUid(socket.handshake.auth),
    );
    if (!parsed.success) {
      error(
        `Rejecting socket '${socket.id}': insecure dev auth requires a valid 'uid' UUID in the handshake auth payload.`,
      );
      next(
        new Error(
          "unauthorized: insecure dev auth requires a valid uid (UUID) in the handshake auth payload",
        ),
      );
      return;
    }
    socket.data.uid = parsed.data;
    warn(
      `[INSECURE-DEV-AUTH] Socket '${socket.id}' bound to self-declared uid '${parsed.data}' WITHOUT access-token validation.`,
    );
    next();
  });
}
