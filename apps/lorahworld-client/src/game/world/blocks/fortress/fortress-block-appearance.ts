// fortress-block-appearance.ts
//
// How the castle blocks' shapes look (see the common package's
// fortress-block-types.ts), split out of block-appearance.ts, one module a
// shape: the iron portcullis (`portcullis-geometry.ts`), the heraldic
// banner (`wall-banner-geometry.ts` — its ironwork vertex-coloured, its
// cloth a sprite), the suit of armour (`armor-stand-geometry.ts`), the
// weapon rack (`weapon-rack-geometry.ts`) and the ivy
// (`ivy-geometry.ts` — two layers of a sprite). The masonry and the arrow
// slit are textured cubes (textures/fortress-face-textures.ts) and the
// cobweb a `cross` sprite (textures/fortress-sprites.ts).

import { DoubleSide, MeshStandardMaterial, type BufferGeometry } from "three";
import type { BlockShape } from "@lorahworld/common/Blocks";
import { getFortressSpriteTexture } from "../../textures/texture-factory";
import { createPortcullisGeometry } from "./portcullis-geometry";
import {
  WALL_BANNER_CLOTH_GROUP,
  WALL_BANNER_IRON_GROUP,
  createWallBannerGeometry,
} from "./wall-banner-geometry";
import { createArmorStandGeometry } from "./armor-stand-geometry";
import { createWeaponRackGeometry } from "./weapon-rack-geometry";
import { createIvyGeometry } from "./ivy-geometry";

/** The geometry of a castle shape, or null for every other shape. */
export function createFortressShapeGeometry(shape: BlockShape): BufferGeometry | null {
  switch (shape) {
    case "portcullis":
      return createPortcullisGeometry();
    case "wall_banner":
      return createWallBannerGeometry();
    case "armor_stand":
      return createArmorStandGeometry();
    case "weapon_rack":
      return createWeaponRackGeometry();
    case "ivy":
      return createIvyGeometry();
    default:
      return null;
  }
}

/** A material drawing a sprite with its background cut out, seen from either side. */
function spriteMaterial(sprite: "ivy" | "banner_cloth"): MeshStandardMaterial {
  return new MeshStandardMaterial({
    map: getFortressSpriteTexture(sprite),
    alphaTest: 0.5,
    transparent: false,
    side: DoubleSide,
    roughness: sprite === "ivy" ? 0.8 : 1,
  });
}

/** The material (set) of a castle shape, or null for every other shape. */
export function createFortressShapeMaterial(
  shape: BlockShape,
): MeshStandardMaterial | MeshStandardMaterial[] | null {
  switch (shape) {
    case "portcullis":
    case "armor_stand":
      // Iron and steel: flat-shaded vertex colours with a dull sheen
      return new MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25, flatShading: true });
    case "weapon_rack":
      return new MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true });
    case "wall_banner": {
      const materials: MeshStandardMaterial[] = [];
      materials[WALL_BANNER_IRON_GROUP] = new MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.6,
        metalness: 0.2,
        flatShading: true,
      });
      materials[WALL_BANNER_CLOTH_GROUP] = spriteMaterial("banner_cloth");
      return materials;
    }
    case "ivy":
      return spriteMaterial("ivy");
    default:
      return null;
  }
}
