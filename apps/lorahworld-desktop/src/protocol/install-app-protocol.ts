// install-app-protocol.ts
//
// Puts the app's request handler (app-request-handler.ts) in front of a
// browser session: every request of the app origin's scheme made in that
// session is answered by it, before any network is involved — so the pages
// load from the export whatever the machine's connection, proxy or DNS say
// about the site's real address.

import type { Session } from "electron";
import type { AuthSessionRouter } from "../auth/auth-session-routes";
import type { StaticExportServer } from "../static-export/serve-static-export";
import { createAppRequestHandler, withAppOrigin } from "./app-request-handler";

export interface AppProtocolOptions {
  /** The game's browser session. */
  session: Session;
  appOrigin: string;
  serveStatic: StaticExportServer;
  routeAuthSession: AuthSessionRouter;
}

export function installAppProtocol({
  session,
  appOrigin,
  serveStatic,
  routeAuthSession,
}: AppProtocolOptions): void {
  const scheme: string = new URL(appOrigin).protocol.replace(/:$/, "");
  session.protocol.handle(
    scheme,
    createAppRequestHandler({
      appOrigin,
      serveStatic,
      routeAuthSession,
      // Past this handler and on to the network, as the page's own
      // cross-origin request (the game server's HTTP routes)
      forward: (request: Request): Promise<Response> =>
        session.fetch(withAppOrigin(request, appOrigin), {
          bypassCustomProtocolHandlers: true,
          credentials: "omit",
        }),
      onError: (error: unknown, request: Request): void => {
        console.error(`[lorahworld] ${request.method} ${request.url} failed:`, error);
      },
    }),
  );
}
