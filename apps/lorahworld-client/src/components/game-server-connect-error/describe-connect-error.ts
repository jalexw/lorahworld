// describe-connect-error.ts
//
// What to tell a player whose connection the game server refused (the
// `connect_error` a handshake middleware sends: a wrong password, a refused
// access token, a client version the server does not accept). Pure: the
// toast in ./toast-game-server-connect-error.tsx shows it.

import {
  parseClientVersionRefusal,
  type ClientVersionRefusal,
} from "@lorahworld/common/ClientVersion";

/** What the player can do about it, as the toast's button. */
export type ConnectErrorRemedy =
  /**
   * Update the desktop app: a link to the site's downloads page, which the
   * app answers with its updater (lib/desktop-app.ts).
   */
  | { kind: "update-app"; url: string }
  /** Reload the page, for the site's latest build. */
  | { kind: "reload" };

export interface ConnectErrorNotice {
  title: string;
  description: string;
  remedy: ConnectErrorRemedy | null;
}

export interface ConnectErrorContext {
  /** Whether the page runs in the desktop app (lib/desktop-app.ts). */
  isDesktopApp: boolean;
  /** Where the desktop app gets its newer versions. */
  desktopDownloadUrl: string;
}

function describeClientVersionRefusalNotice(
  refusal: ClientVersionRefusal,
  { isDesktopApp, desktopDownloadUrl }: ConnectErrorContext,
): ConnectErrorNotice {
  const running: string =
    refusal.client_version === null ? "an older version" : `version ${refusal.client_version}`;
  const accepts = `This game server accepts Lorahworld ${refusal.accepted_client_versions}, and this is ${running}.`;
  if (isDesktopApp) {
    return {
      title: "Update Lorahworld to join this server",
      description: `${accepts} Update the app, then join again.`,
      remedy: { kind: "update-app", url: desktopDownloadUrl },
    };
  }
  return {
    title: "Update Lorahworld to join this server",
    description: `${accepts} Reload the page for the latest version — if it stays the same, close every Lorahworld tab and open it again.`,
    remedy: { kind: "reload" },
  };
}

/** The notice for a refused connection. */
export function describeGameServerConnectError(
  error: Error & { data?: unknown },
  context: ConnectErrorContext,
): ConnectErrorNotice {
  const refusal: ClientVersionRefusal | null = parseClientVersionRefusal(error.data);
  if (refusal !== null) {
    return describeClientVersionRefusalNotice(refusal, context);
  }
  return { title: "Game server refused the connection!", description: error.message, remedy: null };
}
