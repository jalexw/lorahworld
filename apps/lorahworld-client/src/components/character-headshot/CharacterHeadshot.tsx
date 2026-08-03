"use client";

import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import { cn } from "@schemavaults/ui";
import { useEffect, useState, type ReactElement } from "react";
import {
  createCharacterHeadshotDataUrl,
  DEFAULT_HEADSHOT_PIXEL_SIZE,
} from "@/lib/character-headshot";

export interface CharacterHeadshotProps {
  /**
   * Appearance to draw. Null or undefined renders the "no character" question
   * mark instead — e.g. for a player who is connected to the server but has
   * not picked a character yet.
   */
  appearance?: PlayerAppearanceDefinition | null;
  /** Character the headshot is of, used for the alt text. */
  characterName?: string | null;
  /**
   * Edge length of the rendered source image, in pixels. It is scaled up to
   * the element's size with nearest-neighbour filtering, so a small value here
   * is what makes the portrait pixel art.
   */
  pixelSize?: number;
  /** Sizing and shape for the (square) frame; defaults to 40 x 40. */
  className?: string;
}

/**
 * A small pixel-art head-and-shoulders portrait of a character, drawn on the
 * client from the character's appearance definition.
 *
 * The image is generated in an effect rather than during render because it
 * needs a canvas, which server-side rendering does not have; until it exists
 * (and whenever there is no character) the placeholder is shown.
 */
export function CharacterHeadshot({
  appearance = null,
  characterName = null,
  pixelSize = DEFAULT_HEADSHOT_PIXEL_SIZE,
  className,
}: CharacterHeadshotProps): ReactElement {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  // Serialized so that a server announcement re-sending an identical
  // appearance does not re-run the effect.
  const appearanceKey: string | null = appearance
    ? JSON.stringify(appearance)
    : null;

  useEffect((): void => {
    if (appearanceKey === null) {
      setDataUrl(null);
      return;
    }
    setDataUrl(
      createCharacterHeadshotDataUrl(
        JSON.parse(appearanceKey) as PlayerAppearanceDefinition,
        { size: pixelSize },
      ),
    );
  }, [appearanceKey, pixelSize]);

  const label: string = characterName
    ? `Headshot of ${characterName}`
    : appearance
      ? "Character headshot"
      : "No character selected";

  return (
    <div
      className={cn(
        "relative aspect-square h-10 w-10 shrink-0",
        "overflow-hidden rounded-md border border-border bg-muted",
        className,
      )}
    >
      {dataUrl ? (
        // The headshot is a data URL generated in the browser, so there is
        // nothing for next/image to optimize or preload.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={dataUrl}
          alt={label}
          draggable={false}
          className="h-full w-full select-none [image-rendering:pixelated]"
        />
      ) : (
        <span
          role="img"
          aria-label={label}
          className={cn(
            "flex h-full w-full items-center justify-center",
            "text-lg font-semibold text-muted-foreground",
          )}
        >
          ?
        </span>
      )}
    </div>
  );
}

export default CharacterHeadshot;
