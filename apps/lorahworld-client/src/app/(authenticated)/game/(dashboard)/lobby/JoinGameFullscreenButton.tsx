"use client";

import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@schemavaults/ui";
import { Maximize } from "lucide-react";
import useMediaQuery from "@/hooks/useMediaQuery";
import useFullscreen from "@/hooks/useFullscreen";
import { PHONE_SIZE_MEDIA_QUERY } from "@/lib/InputDevice";

/** Where the lobby's join buttons lead. */
export const PLAY_HREF = "/game/play" as const;

/**
 * On a phone-sized screen, a second way into the game beside "Join game":
 * the same join, taking the whole screen first — a phone browser's bars
 * would otherwise eat a good part of it. Fullscreen must be asked for in
 * the tap itself, which is why it is a button and not a link; the page
 * stays fullscreen across the navigation. Hidden where the browser cannot
 * go fullscreen (an iPhone) and when it already is.
 */
export default function JoinGameFullscreenButton(): ReactNode {
  const router = useRouter();
  const phoneSized: boolean = useMediaQuery(PHONE_SIZE_MEDIA_QUERY);
  const { supported, active, enter } = useFullscreen();

  if (!phoneSized || !supported || active) {
    return null;
  }

  return (
    <Button
      variant="outline"
      onClick={(): void => {
        enter();
        router.push(PLAY_HREF);
      }}
      className="flex flex-row flex-nowrap items-center gap-2 hover:cursor-pointer"
    >
      <Maximize className="h-4 w-4" /> Join fullscreen
    </Button>
  );
}
