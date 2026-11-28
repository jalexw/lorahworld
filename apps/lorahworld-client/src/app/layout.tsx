import "server-only";
import type { ReactElement, ReactNode } from "react"
import type { Viewport } from "next";
import ClientGlobalProviders from './client-global-providers';
import { type AppId, getAppEnvironment, getSchemavaultsClientApplicationId, type SchemaVaultsAppEnvironment } from "@schemavaults/auth-server-sdk";
import renderAtRequestTime from "@/lib/static-export/renderAtRequestTime";
import isInsecureDevUidAuthAllowed from "@/lib/config/InsecureDevUidAuth";
import { LORAHWORLD_DARK_PALETTE, LORAHWORLD_THEME_STYLE } from "@/lib/theme/lorahworld-theme";
import displayFont from "./fonts/display-font";

const description = 'A game built for Lorah with love';

export const metadata = {
  title: `${process.env.NODE_ENV === 'development' ? "[DEV] " : ""}Lorahworld`,
  description,
  // The link preview's image is app/opengraph-image.tsx (Next adds it here
  // and copies it to the Twitter card).
  openGraph: {
    type: "website",
    siteName: "Lorahworld",
    title: "Lorahworld",
    description,
  },
  // Added to a phone's home screen (the web app manifest, app/manifest.ts,
  // asks for fullscreen landscape) the game runs without the browser's
  // bars — the only fullscreen an iPhone offers a page.
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Lorahworld",
  },
}

export const viewport: Viewport = {
  themeColor: LORAHWORLD_DARK_PALETTE.background,
  colorScheme: "dark",
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode
  }): Promise<ReactElement> {
  await renderAtRequestTime();
  const client_app_id: AppId = getSchemavaultsClientApplicationId();
  const environment: SchemaVaultsAppEnvironment = getAppEnvironment();
  const allow_insecure_dev_uid: boolean = isInsecureDevUidAuthAllowed();

  return (
    // Always dark, in the Lorahworld palette (lib/theme/lorahworld-theme.ts),
    // so every page around the game shares the game's own night-and-gold look.
    <html
      lang="en"
      className={`dark w-screen h-screen ${displayFont.variable}`}
      style={LORAHWORLD_THEME_STYLE}
    >
      <body className="w-screen h-screen">
        <ClientGlobalProviders
          environment={environment}
          app_id={client_app_id}
          allow_insecure_dev_uid={allow_insecure_dev_uid}
        >
          {children}
        </ClientGlobalProviders>
      </body>
    </html>
  )
}
