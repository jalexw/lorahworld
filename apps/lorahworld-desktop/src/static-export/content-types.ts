// content-types.ts
//
// The Content-Type of each kind of file a static export holds. Chromium
// refuses a script or a stylesheet served under the wrong type, so anything
// not listed is sent as a download-safe binary rather than guessed at.

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  // The router's data for a page (React Server Components payloads)
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".wasm": "application/wasm",
  ".webmanifest": "application/manifest+json",
};

export const FALLBACK_CONTENT_TYPE = "application/octet-stream" as const;

/** The Content-Type for a file, by its extension. */
export function contentTypeOf(filePath: string): string {
  const name: string = filePath.slice(filePath.lastIndexOf("/") + 1);
  const dot: number = name.lastIndexOf(".");
  if (dot <= 0) {
    return FALLBACK_CONTENT_TYPE;
  }
  return CONTENT_TYPES[name.slice(dot).toLowerCase()] ?? FALLBACK_CONTENT_TYPE;
}

/** Whether a file is a page (the documents the content security policy rides on). */
export function isHtmlFile(filePath: string): boolean {
  return filePath.toLowerCase().endsWith(".html");
}
