/**
 * Where the wiki's "Play now" button sends a visitor. Kept pure so the routing
 * rule can be unit-tested away from the auth provider.
 */
export interface ResolvePlayNowHrefOptions {
  /**
   * Whether the insecure self-declared Player UID dev flow is enabled. There
   * is no auth server to sign in against in that mode, so the connect form
   * is reachable without an account.
   */
  allow_insecure_dev_uid: boolean;
  /**
   * Whether the SchemaVaults auth client currently has a signed-in user.
   * Treated as `false` until the auth client is ready — the login page itself
   * bounces an already-authenticated visitor on to the connect page.
   */
  authenticated: boolean;
  /** The game connection form page. */
  connect_uri: string;
  /** The auth server's login page. */
  login_uri: string;
}

export function resolvePlayNowHref({
  allow_insecure_dev_uid,
  authenticated,
  connect_uri,
  login_uri,
}: ResolvePlayNowHrefOptions): string {
  if (allow_insecure_dev_uid || authenticated) {
    return connect_uri;
  }
  return login_uri;
}

export default resolvePlayNowHref;
