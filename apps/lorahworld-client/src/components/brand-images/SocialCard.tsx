import type { ReactElement } from "react";
import { LORAHWORLD_DARK_PALETTE } from "@/lib/theme/lorahworld-theme";
import { BRAND_IMAGE_FONT_FAMILY } from "./brand-image-assets";
import StillSkyBackdrop from "./StillSkyBackdrop";

/** The size every link preview crops to well (1.91:1). */
export const SOCIAL_CARD_SIZE = { width: 1200, height: 630 } as const;

/** The gilt of the title screen's wordmark (`components/title-screen/GameTitle`). */
const WORDMARK_GILT = "linear-gradient(to bottom, #f7e4ad 0%, #d4a94f 55%, #9a6b23 100%)";

const MEDALLION_SIZE = 168;
/** Small enough that the horn's tip clears the medallion's rim. */
const MEDALLION_UNICORN_SIZE = 128;

export interface SocialCardProps {
  /** The line under the wordmark. */
  tagline: string;
  /** The unicorn, as a data URI (`loadUnicornIconDataUri`). */
  unicornSrc: string;
}

/**
 * The link preview (`app/opengraph-image.tsx`), drawn by `next/og`: the title
 * screen itself — the night sky over the hills, the gilded Cinzel wordmark
 * over its flourish and the tagline — with the unicorn on a gold-rimmed
 * medallion above it. Satori lays out flexbox only, so every box with more
 * than one child is `display: flex`.
 */
export default function SocialCard({
  tagline,
  unicornSrc,
}: SocialCardProps): ReactElement {
  const { width, height } = SOCIAL_CARD_SIZE;
  const palette = LORAHWORLD_DARK_PALETTE;
  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        width,
        height,
        backgroundColor: palette.background,
        fontFamily: BRAND_IMAGE_FONT_FAMILY,
        color: palette.foreground,
      }}
    >
      <StillSkyBackdrop width={width} height={height} hillsShare={0.32} starScale={1.6} />
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width,
          height,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          paddingBottom: 24,
        }}
      >
        <div
          style={{
            display: "flex",
            width: MEDALLION_SIZE,
            height: MEDALLION_SIZE,
            borderRadius: MEDALLION_SIZE / 2,
            border: `4px solid ${palette.primary}`,
            backgroundImage: `radial-gradient(circle at 50% 35%, ${palette.accent} 0%, ${palette.card} 70%)`,
            boxShadow: "0 0 48px rgba(212, 169, 79, 0.45)",
            overflow: "hidden",
            justifyContent: "flex-end",
            alignItems: "flex-end",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- satori draws <img> */}
          <img src={unicornSrc} width={MEDALLION_UNICORN_SIZE} height={MEDALLION_UNICORN_SIZE} alt="" />
        </div>
        <div
          style={{
            marginTop: 18,
            fontSize: 132,
            fontWeight: 700,
            letterSpacing: 4,
            lineHeight: 1.1,
            backgroundImage: WORDMARK_GILT,
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          Lorahworld
        </div>
        <div style={{ display: "flex", alignItems: "center", marginTop: 10 }}>
          <div
            style={{
              width: 140,
              height: 2,
              backgroundImage: `linear-gradient(to right, rgba(212, 169, 79, 0), ${palette.primary})`,
            }}
          />
          <div
            style={{
              width: 12,
              height: 12,
              margin: "0 18px",
              backgroundColor: palette.primary,
              transform: "rotate(45deg)",
            }}
          />
          <div
            style={{
              width: 140,
              height: 2,
              backgroundImage: `linear-gradient(to left, rgba(212, 169, 79, 0), ${palette.primary})`,
            }}
          />
        </div>
        <div
          style={{
            marginTop: 22,
            fontSize: 30,
            letterSpacing: 6,
            textTransform: "uppercase",
            color: palette.foreground,
            opacity: 0.85,
          }}
        >
          {tagline}
        </div>
      </div>
    </div>
  );
}
