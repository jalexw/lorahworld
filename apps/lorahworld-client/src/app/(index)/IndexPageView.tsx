"use client";

import type { ReactElement } from "react";
import usePreloadConnectPageEffect from "./usePreloadConnectPageEffect";
import { AuthActionButtons } from "@schemavaults/auth-ui";
import InsecureDevConnectLink from "./InsecureDevConnectLink";
import OfflineCharacterAppearanceEditorLink from "./OfflineCharacterAppearanceEditorLink";
import DocsLink from "./DocsLink";
import LogoutLink from "./LogoutLink";

export default function IndexPageView(): ReactElement {
  usePreloadConnectPageEffect();

  return (
    <main className="flex flex-col items-center justify-start gap-4 md:gap-6 lg:gap-8">
      <h1 className="text-4xl font-bold py-8">@lorahworld/client</h1>

      <AuthActionButtons authenticatedLinkLabel="Connect to a game server" />

      <InsecureDevConnectLink />

      <OfflineCharacterAppearanceEditorLink />

      <DocsLink />

      <LogoutLink />
    </main>
  )
}
