"use client";

import type { ReactElement } from "react";
import usePreloadConnectPageEffect from "./usePreloadConnectPageEffect";
import { AuthActionButtons } from "@schemavaults/auth-ui";
import InsecureDevConnectLink from "./InsecureDevConnectLink";
import OfflineCharacterAppearanceEditorLink from "./OfflineCharacterAppearanceEditorLink";
import DocsLink from "./DocsLink";
import LogoutLink from "./LogoutLink";
import TitleScreen from "@/components/title-screen/TitleScreen";

/**
 * `@schemavaults/auth-ui` hard-codes its primary sign in / connect button
 * green; recolour it in the theme's gold from the wrapper so the title
 * screen's call to action matches every other primary button. Should the
 * library rename the class, the button simply falls back to its own green.
 */
const GILDED_AUTH_BUTTON: string =
  "[&_.bg-green-500]:bg-primary [&_.bg-green-500]:text-primary-foreground " +
  "[&_.bg-green-500:hover]:bg-primary/85";

export default function IndexPageView(): ReactElement {
  usePreloadConnectPageEffect();

  return (
    <TitleScreen tagline="A game built for Lorah, with love" panelClassName="max-w-sm p-6">
      <nav
        aria-label="Main menu"
        className="flex flex-col items-center justify-start gap-5 text-center"
      >
        <AuthActionButtons
          authenticatedLinkLabel="Connect to a game server"
          className={GILDED_AUTH_BUTTON}
        />

        <InsecureDevConnectLink />

        <OfflineCharacterAppearanceEditorLink />

        <DocsLink />

        <LogoutLink />
      </nav>
    </TitleScreen>
  )
}
