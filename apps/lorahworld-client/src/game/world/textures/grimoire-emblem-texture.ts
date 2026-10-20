// grimoire-emblem-texture.ts — the GPU texture of a grimoire's cover
// emblem (see `grimoire-sprites/render-grimoire-emblem.ts`), made once per
// book and shared by every copy of it held anywhere.

import type { DataTexture } from "three";
import type { GrimoireItemTypeId } from "@lorahworld/common/Inventory";
import { createPixelTexture } from "./texture-factory";
import { renderGrimoireEmblem } from "./grimoire-sprites";

const emblemTextures = new Map<GrimoireItemTypeId, DataTexture>();

/** The book's emblem as a crisp, clamped pixel-art texture. */
export function getGrimoireEmblemTexture(grimoire_id: GrimoireItemTypeId): DataTexture {
  let texture: DataTexture | undefined = emblemTextures.get(grimoire_id);
  if (!texture) {
    texture = createPixelTexture(renderGrimoireEmblem(grimoire_id), {
      wrap: "clamp",
      mipmaps: false,
    });
    emblemTextures.set(grimoire_id, texture);
  }
  return texture;
}
