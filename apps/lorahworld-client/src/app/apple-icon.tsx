import { ImageResponse } from "next/og";
import AppIconTile from "@/components/brand-images/AppIconTile";
import { loadUnicornIconDataUri } from "@/components/brand-images/brand-image-assets";

// The iOS home screen icon (<link rel="apple-touch-icon">): the unicorn on
// the night sky, opaque because iOS fills an icon's transparency with black.
// Rendered once at build time.

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon(): Promise<ImageResponse> {
  return new ImageResponse(
    <AppIconTile
      size={size.width}
      purpose="apple-touch"
      unicornSrc={await loadUnicornIconDataUri()}
    />,
    size,
  );
}
