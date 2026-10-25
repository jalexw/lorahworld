// cloud-field-texture.ts
//
// The cloud field (`cloud-cells.ts`) on the GPU, twice over from one render:
// read cell by cell (nearest) by the clouds overhead, whose edges are crisp
// block edges, and blended between cell centres (linear) by the cloud
// shadows on the terrain, whose edges are soft. Both wrap, as the field
// tiles, and hold raw data — no colour-space conversion, no mipmaps. Each is
// created once, on first use, and shared for the life of the page.

import {
  DataTexture,
  LinearFilter,
  NearestFilter,
  NoColorSpace,
  RepeatWrapping,
  RGBAFormat,
  UnsignedByteType,
  type MagnificationTextureFilter,
} from "three";
import { renderCloudField } from "./cloud-cells";
import type { IPixelImage } from "./pixel-textures";

let field: IPixelImage | null = null;
let cellTexture: DataTexture | null = null;
let shadowTexture: DataTexture | null = null;

/** The rendered cloud field (cached): rank in red, shade in green. */
export function getCloudField(): IPixelImage {
  field ??= renderCloudField();
  return field;
}

function createCloudFieldTexture(filter: MagnificationTextureFilter): DataTexture {
  const image: IPixelImage = getCloudField();
  // Row y of the field is the texture's row y (v = (y + 0.5) / size), unflipped
  const texture = new DataTexture(
    new Uint8Array(image.data.buffer, image.data.byteOffset, image.data.byteLength),
    image.width,
    image.height,
    RGBAFormat,
    UnsignedByteType,
  );
  texture.colorSpace = NoColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = filter;
  texture.minFilter = filter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

/** The field read cell by cell, for the clouds' crisp block edges. */
export function getCloudCellTexture(): DataTexture {
  cellTexture ??= createCloudFieldTexture(NearestFilter);
  return cellTexture;
}

/** The field blended between cells, for soft cloud shadows. */
export function getCloudShadowTexture(): DataTexture {
  shadowTexture ??= createCloudFieldTexture(LinearFilter);
  return shadowTexture;
}
