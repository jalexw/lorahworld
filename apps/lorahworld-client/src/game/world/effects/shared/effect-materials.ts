// effect-materials.ts
//
// The few material looks every transient effect is built from. They stick
// to the material settings the shader warm-up already compiles for the
// projectiles and impact blasts (an unlit basic material, transparent or
// not; a lit standard one, translucent, or opaque and flat-shaded like a
// boulder), so a spell visual or a status effect appearing mid-game never
// compiles a shader program of its own. Additive blending and depthWrite
// are not part of a program's key, so the glows may use them freely.

import {
  AdditiveBlending,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type ColorRepresentation,
} from "three";

/** A soft additive glow: light, mist, motes, rings. */
export function createGlowMaterial(color: ColorRepresentation, opacity: number): MeshBasicMaterial {
  return new MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: AdditiveBlending,
    depthWrite: false,
  });
}

/** A translucent, normally blended veil (a cloud, frost on the ground). */
export function createVeilMaterial(color: ColorRepresentation, opacity: number): MeshBasicMaterial {
  return new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
}

/** A solid, unlit core of light (a bolt's heart, a mote's centre). */
export function createCoreMaterial(color: ColorRepresentation): MeshBasicMaterial {
  return new MeshBasicMaterial({ color });
}

/** Lit, glossy, translucent ice. */
export function createIceMaterial(color: ColorRepresentation, glow: ColorRepresentation): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color,
    emissive: glow,
    emissiveIntensity: 0.5,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.85,
  });
}

/** Matte, flat-shaded rock (debris, stone motes). */
export function createRockMaterial(color: ColorRepresentation): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness: 1, metalness: 0, flatShading: true });
}

/** Lit, opaque and smooth (a feather). */
export function createSoftMaterial(color: ColorRepresentation): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness: 0.9, metalness: 0 });
}
