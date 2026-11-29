// electron-upstream-fetch.ts
//
// How the auth session routes call the auth server from the main process:
// through Chromium's network stack (the system's proxy and certificate
// settings apply, as they do to the game's own traffic), as a plain
// server-to-server request — no cookies, no redirects followed, and the
// `Origin` header the routes set sent as given rather than turning the call
// into a CORS request (which `net.fetch` would).

import { net, type Session } from "electron";
import type { AuthSessionUpstreamFetch } from "@schemavaults/auth-server-sdk/auth-session-route";

/** Statuses a `Response` may not carry a body with. */
const NULL_BODY_STATUSES: readonly number[] = [204, 205, 304];

export function createElectronUpstreamFetch(session: Session): AuthSessionUpstreamFetch {
  return (url, init): Promise<Response> =>
    new Promise<Response>((resolve, reject): void => {
      const request = net.request({
        url,
        method: init.method ?? "GET",
        session,
        credentials: "omit",
        redirect: "manual",
        cache: "no-store",
      });
      new Headers(init.headers).forEach((value: string, name: string): void => {
        request.setHeader(name, value);
      });

      const signal: AbortSignal | null | undefined = init.signal;
      const onAbort = (): void => {
        request.abort();
        reject(signal?.reason ?? new Error("The request to the auth server was aborted"));
      };
      if (signal?.aborted) {
        onAbort();
        return;
      }
      signal?.addEventListener("abort", onAbort, { once: true });
      const settle = (): void => signal?.removeEventListener("abort", onAbort);

      request.on("response", (response): void => {
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer): void => {
          chunks.push(chunk);
        });
        response.on("error", (e: unknown): void => {
          settle();
          reject(e);
        });
        response.on("end", (): void => {
          settle();
          const headers = new Headers();
          for (const [name, value] of Object.entries(response.headers)) {
            for (const item of Array.isArray(value) ? value : [value]) {
              headers.append(name, item);
            }
          }
          try {
            resolve(
              new Response(
                NULL_BODY_STATUSES.includes(response.statusCode)
                  ? null
                  : new Uint8Array(Buffer.concat(chunks)),
                { status: response.statusCode, statusText: response.statusMessage, headers },
              ),
            );
          } catch (e: unknown) {
            reject(e);
          }
        });
      });
      // Not followed: the routes ask for no redirects, and the auth server's
      // API never sends one
      request.on("redirect", (statusCode: number): void => {
        settle();
        request.abort();
        reject(new Error(`The auth server answered with a redirect (HTTP ${statusCode})`));
      });
      request.on("error", (e: Error): void => {
        settle();
        reject(e);
      });

      if (typeof init.body === "string") {
        request.write(init.body);
      }
      request.end();
    });
}
