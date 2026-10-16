import { ImageResponse } from "next/og";
import {
  loadBrandImageFonts,
  loadUnicornIconDataUri,
} from "@/components/brand-images/brand-image-assets";
import SocialCard, { SOCIAL_CARD_SIZE } from "@/components/brand-images/SocialCard";

// The link preview every page shares (og:image, and twitter:image, which
// Next fills from it): the title screen as a still picture. Rendered once
// at build time — it reads nothing per request.

export const alt = "Lorahworld — a game built for Lorah, with love";
export const size = SOCIAL_CARD_SIZE;
export const contentType = "image/png";

export default async function OpenGraphImage(): Promise<ImageResponse> {
  const [fonts, unicornSrc] = await Promise.all([
    loadBrandImageFonts(),
    loadUnicornIconDataUri(),
  ]);
  return new ImageResponse(
    <SocialCard tagline="A game built for Lorah, with love" unicornSrc={unicornSrc} />,
    { ...size, fonts },
  );
}
