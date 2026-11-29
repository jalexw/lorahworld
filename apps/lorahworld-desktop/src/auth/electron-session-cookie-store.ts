// electron-session-cookie-store.ts
//
// Keeps the auth session cookie in the cookie store of the game's own
// browser session: HTTP-only, so no page script can read it, persisted with
// the session, and encrypted on disk where the operating system offers a key
// store (the `enableCookieEncryption` fuse, see electron-builder.yml).

import type { Session } from "electron";
import type { SessionCookieStore } from "./session-cookie";

export function createElectronSessionCookieStore(
  session: Session,
  appOrigin: string,
): SessionCookieStore {
  const secure: boolean = appOrigin.startsWith("https://");
  return {
    async get(name: string): Promise<string | null> {
      const [cookie] = await session.cookies.get({ url: appOrigin, name });
      return cookie?.value ?? null;
    },
    async set(name: string, value: string, maxAgeSeconds: number | null): Promise<void> {
      await session.cookies.set({
        url: appOrigin,
        name,
        value,
        path: "/",
        secure,
        httpOnly: true,
        sameSite: "strict",
        // Without a date the cookie would last only until the app closes
        ...(maxAgeSeconds !== null
          ? { expirationDate: Math.floor(Date.now() / 1000) + maxAgeSeconds }
          : {}),
      });
      await session.cookies.flushStore();
    },
    async remove(name: string): Promise<void> {
      await session.cookies.remove(appOrigin, name);
      await session.cookies.flushStore();
    },
  };
}
