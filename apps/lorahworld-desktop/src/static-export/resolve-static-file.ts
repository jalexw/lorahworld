// resolve-static-file.ts
//
// Which file of a static export answers a URL path. The export
// (`next build` with `output: "export"`) writes a page at `/game/lobby` as
// `game/lobby.html`, its router data as `game/lobby.txt` and
// `game/lobby/__next.*.txt`, and everything else under its own name.

/**
 * The files that could answer `pathname`, most specific first, as
 * `/`-separated paths relative to the export's root. Empty when the path is
 * not one a page could ask for (it cannot be decoded, or it tries to leave
 * the root): the request is refused rather than resolved.
 */
export function resolveStaticFileCandidates(pathname: string): string[] {
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return [];
  }
  // No NUL, no Windows separators, and no drive letter or stream (`C:`,
  // `file:stream`) for a path to be re-rooted by
  if (!decoded.startsWith("/") || /[\0\\:]/.test(decoded)) {
    return [];
  }
  const segments: string[] = decoded.split("/").filter((segment: string): boolean => segment !== "");
  if (segments.some((segment: string): boolean => segment === "." || segment === "..")) {
    return [];
  }
  if (segments.length === 0) {
    return ["index.html"];
  }
  const relative: string = segments.join("/");
  if (decoded.endsWith("/")) {
    return [`${relative}.html`, `${relative}/index.html`];
  }
  return [relative, `${relative}.html`, `${relative}/index.html`];
}

/** The page shown for a path nothing answers. */
export const NOT_FOUND_PAGE = "404.html" as const;
