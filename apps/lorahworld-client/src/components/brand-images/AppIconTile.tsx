import type { ReactElement } from "react";
import { LORAHWORLD_DARK_PALETTE } from "@/lib/theme/lorahworld-theme";
import {
  appIconUnicornBox,
  type AppIconPurpose,
  type AppIconUnicornBox,
} from "./app-icon-layout";
import StillSkyBackdrop from "./StillSkyBackdrop";

export interface AppIconTileProps {
  size: number;
  purpose: AppIconPurpose;
  /** The unicorn, as a data URI (`loadUnicornIconDataUri`). */
  unicornSrc: string;
}

/**
 * A home screen icon drawn by `next/og` (`app/apple-icon.tsx`,
 * `app/maskable-icon.png/route.tsx`): the favicon's unicorn against the
 * title screen's night sky, in the glow of its violet aurora. Opaque, unlike
 * the favicon, since home screens put their own backdrop behind
 * transparency.
 */
export default function AppIconTile({
  size,
  purpose,
  unicornSrc,
}: AppIconTileProps): ReactElement {
  const unicorn: AppIconUnicornBox = appIconUnicornBox(size, purpose);
  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        width: size,
        height: size,
        backgroundColor: LORAHWORLD_DARK_PALETTE.background,
      }}
    >
      <StillSkyBackdrop
        width={size}
        height={size}
        hillsShare={0.4}
        starScale={size / 240}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: size,
          height: size,
          backgroundImage:
            "radial-gradient(circle at 60% 48%, rgba(110, 86, 200, 0.55) 0%, " +
            "rgba(110, 86, 200, 0) 58%)",
        }}
      />
      {/* eslint-disable-next-line @next/next/no-img-element -- satori draws <img> */}
      <img
        src={unicornSrc}
        width={unicorn.side}
        height={unicorn.side}
        style={{ position: "absolute", left: unicorn.offset, top: unicorn.offset }}
        alt=""
      />
    </div>
  );
}
