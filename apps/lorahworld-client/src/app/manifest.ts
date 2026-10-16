import type { MetadataRoute } from "next";
import { LORAHWORLD_DARK_PALETTE } from "@/lib/theme/lorahworld-theme";

/**
 * The web app manifest: added to a phone's home screen, the game opens
 * fullscreen and in landscape, with no browser bars around it — which is
 * also the only way a page gets the whole screen on an iPhone, whose
 * browser has no Fullscreen API for pages (the in-game fullscreen offer
 * shows how to add the game to the home screen there). The icons are the
 * favicon's unicorn (`app/icon.png`) and, for Android's shaped icons, the
 * same unicorn on the night sky (`app/maskable-icon.png/route.tsx`); iOS
 * takes `app/apple-icon.tsx`.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lorahworld",
    short_name: "Lorahworld",
    description: "A game built for Lorah with love",
    start_url: "/",
    display: "fullscreen",
    orientation: "landscape",
    background_color: LORAHWORLD_DARK_PALETTE.background,
    theme_color: LORAHWORLD_DARK_PALETTE.background,
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/maskable-icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
