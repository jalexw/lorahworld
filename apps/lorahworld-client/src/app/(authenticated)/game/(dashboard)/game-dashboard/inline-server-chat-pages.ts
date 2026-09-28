// inline-server-chat-pages.ts
//
// The dashboard pages that render the server chat panel in their own content,
// so the top bar's chat button must not badge messages as unread there.

/** Root-relative paths of the pages with an inline `GameServerChatPanel`. */
export const PAGES_WITH_INLINE_SERVER_CHAT: readonly string[] = ["/game/lobby"];

/** `pathname` without its query string, hash or trailing slash. */
function normalizePathname(pathname: string): string {
  const path: string = pathname.split(/[?#]/, 1)[0] ?? "";
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}

/** Whether the page at `pathname` already shows the server chat inline. */
export function pageShowsServerChatInline(
  pathname: string | null | undefined,
): boolean {
  if (typeof pathname !== "string") {
    return false;
  }
  return PAGES_WITH_INLINE_SERVER_CHAT.includes(normalizePathname(pathname));
}
