// navigation-policy.ts
//
// Where each window of the app may go. The game's window shows the app's
// own pages and nothing else: the pages run with the player's session, so no
// other site's document is ever loaded beside them. Signing in happens on
// the auth server's pages, in a window of its own that shares nothing with
// the game's — and comes back the moment the auth server sends the player to
// one of the app's pages.
//
// One page of the app's origin is not the app's: /downloads, the site's
// downloads page (pruned from the export). The page links there to update a
// refused app, so in the app the link means "update": the updater answers
// it (updates/start-auto-updates.ts).

export interface NavigationOrigins {
  /** The origin the app's pages are served under. */
  appOrigin: string;
  /** The auth server's origin, where signing in happens (null: no sign-in window). */
  authOrigin: string | null;
}

/** The site's downloads page: in the app, a request to update. */
export const DOWNLOADS_PATH = "/downloads" as const;

export type MainWindowNavigation =
  /** One of the app's own pages. */
  | "app"
  /** The site's downloads page: the updater takes it. */
  | "downloads"
  /** The auth server: continue in the sign-in window. */
  | "sign-in"
  /** Another site: hand it to the player's browser. */
  | "external"
  /** Nothing the app should open at all. */
  | "deny";

export type SignInWindowNavigation =
  /** Back at one of the app's pages: signing in is over, the game's window takes it. */
  | "return-to-app"
  /** A page of the sign-in (the auth server's, or an identity provider's). */
  | "continue"
  | "deny";

function parseUrl(url: string): URL | null {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

/** Where a navigation of the game's window to `url` goes. */
export function classifyMainWindowNavigation(
  url: string,
  { appOrigin, authOrigin }: NavigationOrigins,
): MainWindowNavigation {
  const target: URL | null = parseUrl(url);
  if (target === null) {
    return "deny";
  }
  if (target.origin === appOrigin) {
    const { pathname } = target;
    return pathname === DOWNLOADS_PATH || pathname.startsWith(`${DOWNLOADS_PATH}/`)
      ? "downloads"
      : "app";
  }
  if (authOrigin !== null && target.origin === authOrigin) {
    return "sign-in";
  }
  // Only web links leave the app; never a file, a script or another program
  return target.protocol === "https:" ? "external" : "deny";
}

/** Where a navigation of the sign-in window to `url` goes. */
export function classifySignInWindowNavigation(
  url: string,
  { appOrigin, authOrigin }: NavigationOrigins,
): SignInWindowNavigation {
  const target: URL | null = parseUrl(url);
  if (target === null) {
    return "deny";
  }
  if (target.origin === appOrigin) {
    return "return-to-app";
  }
  // The auth server itself (plain HTTP on a developer's machine), or a page
  // it sends the player through on the way — always over TLS
  if (target.origin === authOrigin || target.protocol === "https:") {
    return "continue";
  }
  return "deny";
}
