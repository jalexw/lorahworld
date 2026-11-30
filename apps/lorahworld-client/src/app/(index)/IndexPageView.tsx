"use client";

import type { ReactElement } from "react";
import usePreloadConnectPageEffect from "./usePreloadConnectPageEffect";
import { AuthActionButtons } from "@schemavaults/auth-ui";
import InsecureDevConnectLink from "./InsecureDevConnectLink";
import OfflineCharacterAppearanceEditorLink from "./OfflineCharacterAppearanceEditorLink";
import PlayOfflineLink from "./PlayOfflineLink";
import DocsLink from "./DocsLink";
import DesktopAppLink from "./DesktopAppLink";
import LogoutLink from "./LogoutLink";
import QuitGameButton from "./QuitGameButton";
import TitleScreen from "@/components/title-screen/TitleScreen";
import { isRouteInBuild } from "@/lib/static-export/static-export-build";

/**
 * `@schemavaults/auth-ui` hard-codes its primary sign in / connect button
 * green; recolour it in the theme's gold from the wrapper so the title
 * screen's call to action matches every other primary button. Should the
 * library rename the class, the button simply falls back to its own green.
 */
const GILDED_AUTH_BUTTON: string =
  "[&_.bg-green-500]:bg-primary [&_.bg-green-500]:text-primary-foreground " +
  "[&_.bg-green-500:hover]:bg-primary/85";

/**
 * While the session loads, `<AuthActionButtons />` shows a 24px spinner, then
 * swaps in a row of 40px buttons ("Connect to a game server", or "Sign In" /
 * "Register"). Hold its container at the buttons' height and the panel's full
 * width from the first paint, so the swap neither grows the panel (shifting
 * the vertically centred title screen) nor moves the container's own edges;
 * the spinner sits centred in the reserved space. A minimum rather than a
 * fixed height, so the buttons can still wrap on a very narrow screen.
 */
const AUTH_BUTTONS_SLOT: string = "min-h-10 w-full";

export default function IndexPageView(): ReactElement {
  usePreloadConnectPageEffect();

  return (
    <TitleScreen
      tagline="A game built for Lorah, with love"
      panelClassName="max-w-sm p-6"
      overlay={
        <>
          <LogoutLink />
          <QuitGameButton />
        </>
      }
    >
      <nav
        aria-label="Main menu"
        className="flex flex-col items-center justify-start gap-5 text-center"
      >
        <AuthActionButtons
          authenticatedLinkLabel="Connect to a game server"
          className={`${AUTH_BUTTONS_SLOT} ${GILDED_AUTH_BUTTON}`}
        />

        <InsecureDevConnectLink />

        <PlayOfflineLink />

        {/* A static export (the desktop app) leaves these pages out (lib/static-export) */}
        {isRouteInBuild("/offline-character-appearance-editor") && (
          <OfflineCharacterAppearanceEditorLink />
        )}

        {isRouteInBuild("/docs") && <DocsLink />}

        {isRouteInBuild("/downloads") && <DesktopAppLink />}
      </nav>
    </TitleScreen>
  )
}
