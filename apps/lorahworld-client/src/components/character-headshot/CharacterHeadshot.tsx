"use client";

import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import { cn } from "@schemavaults/ui";
import { useEffect, useState, type ReactElement } from "react";
import {
  characterAppearanceCacheKey,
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
   * Edge length of the rendered source image, in pixels. Scaling to the
   * element's size uses nearest-neighbour filtering, so keep the frame at a
   * whole multiple of this to avoid an uneven pixel grid.
   */
  pixelSize?: number;
  /**
   * Sizing and shape for the (square) frame. Defaults to 48 x 48, matching
   * {@link DEFAULT_HEADSHOT_PIXEL_SIZE} pixel for pixel.
   */
  className?: string;
}

type CleanupFn = () => void;

/**
 * A small pixel-art head-and-shoulders portrait of a character, drawn on the
 * client by rendering the real character model offscreen.
 *
 * The image is generated in an effect rather than during render because it
 * needs a WebGL canvas, which server-side rendering does not have; until it
 * exists (and whenever there is no character) the placeholder is shown.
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
    ? characterAppearanceCacheKey(appearance)
    : null;

  useEffect((): void | CleanupFn => {
    if (!appearance) {
      setDataUrl(null);
      return;
    }
    // Headshots are drawn one at a time on a shared canvas, so a render
    // started here may resolve after the appearance has changed again.
    let current: boolean = true;
    void createCharacterHeadshotDataUrl(appearance, { size: pixelSize }).then(
      (rendered: string | null): void => {
        if (current) {
          setDataUrl(rendered);
        }
      },
    );
    return (): void => {
      current = false;
    };
    // Keyed on the serialized appearance, not on its identity: the lobby
    // rebuilds its player objects on every server announcement.
  }, [appearanceKey, pixelSize]);

  const label: string = characterName
    ? `Headshot of ${characterName}`
    : appearance
      ? "Character headshot"
      : "No character selected";

  return (
    <div
      className={cn(
        "relative aspect-square h-12 w-12 shrink-0",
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
