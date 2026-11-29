// content-security-policy.ts
//
// The Content-Security-Policy every page of the app is served with. The app
// is the files it ships: no script, style, font or frame comes from anywhere
// else, so a page tricked into referencing one is refused by the browser.
// What stays open is what the game needs — it connects to whichever game
// server the player names.

/** The policy, as its directives in order. */
export const CONTENT_SECURITY_POLICY_DIRECTIVES: readonly (readonly [string, readonly string[]])[] =
  [
    ["default-src", ["'self'"]],
    // Next.js boots each page from inline scripts (an export has no server to
    // put a nonce on them); nothing may come from another origin, and nothing
    // is evaluated from strings but WebAssembly.
    ["script-src", ["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'"]],
    ["style-src", ["'self'", "'unsafe-inline'"]],
    // Canvases become data: / blob: images (character headshots, textures)
    ["img-src", ["'self'", "data:", "blob:"]],
    ["font-src", ["'self'", "data:"]],
    ["media-src", ["'self'", "data:", "blob:"]],
    ["worker-src", ["'self'", "blob:"]],
    // Any game server over TLS, or one on this machine
    [
      "connect-src",
      [
        "'self'",
        "https:",
        "wss:",
        "http://localhost:*",
        "ws://localhost:*",
        "http://127.0.0.1:*",
        "ws://127.0.0.1:*",
        "data:",
        "blob:",
      ],
    ],
    ["object-src", ["'none'"]],
    ["frame-src", ["'none'"]],
    ["frame-ancestors", ["'none'"]],
    ["base-uri", ["'self'"]],
    ["form-action", ["'self'"]],
  ];

/** The policy as the value of a `Content-Security-Policy` header. */
export function buildContentSecurityPolicy(): string {
  return CONTENT_SECURITY_POLICY_DIRECTIVES.map(
    ([directive, sources]): string => `${directive} ${sources.join(" ")}`,
  ).join("; ");
}
