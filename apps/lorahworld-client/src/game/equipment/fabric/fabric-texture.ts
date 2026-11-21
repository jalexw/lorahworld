import type { DataTexture } from "three";
import type { IWearablePattern } from "@lorahworld/common/Equipment";
import { createPixelTexture } from "@/game/world/textures/texture-factory";
import { renderFabricPatternTile } from "./fabric-pattern-tiles";
import { resolveFabricColors } from "./fabric";

/**
 * Every print in every colour it has been drawn in, shared for the life of
 * the page like the terrain's textures: a garment's material takes one as
 * its map, and every character in the same dress shares it.
 */
const FABRIC_TEXTURES = new Map<string, DataTexture>();

/** The tiling texture of a print over cloth of `color` (one tile per UV unit). */
export function getFabricPatternTexture(color: string, pattern: IWearablePattern): DataTexture {
  const key: string = `${pattern.pattern_id}|${color}|${pattern.accent_color}|${pattern.detail_color ?? ""}`;
  let texture: DataTexture | undefined = FABRIC_TEXTURES.get(key);
  if (!texture) {
    texture = createPixelTexture(
      renderFabricPatternTile(pattern.pattern_id, resolveFabricColors(color, pattern)),
      { wrap: "repeat", mipmaps: true },
    );
    FABRIC_TEXTURES.set(key, texture);
  }
  return texture;
}
