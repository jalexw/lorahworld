import { ImageResponse } from "next/og";
import AppIconTile from "@/components/brand-images/AppIconTile";
import { loadUnicornIconDataUri } from "@/components/brand-images/brand-image-assets";

// The web app manifest's maskable icon (`app/manifest.ts`), served at
// /maskable-icon.png: Android crops it to its own icon shape, so the unicorn
// sits inside the safe zone on a sky that fills the whole tile. Rendered
// once at build time.

export const dynamic = "force-static";

const MASKABLE_ICON_SIZE = 512;

export async function GET(): Promise<ImageResponse> {
  return new ImageResponse(
    <AppIconTile
      size={MASKABLE_ICON_SIZE}
      purpose="maskable"
      unicornSrc={await loadUnicornIconDataUri()}
    />,
    { width: MASKABLE_ICON_SIZE, height: MASKABLE_ICON_SIZE },
  );
}
