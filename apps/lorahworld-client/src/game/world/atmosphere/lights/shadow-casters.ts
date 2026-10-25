// shadow-casters.ts
//
// Characters and mobs throwing shadows (and standing in them). Blocks and
// the terrain set their shadow flags where they are drawn, but a character
// is dozens of meshes that come and go — a hat put on, an item swapped into
// the hand — and three.js has no inherited `castShadow`. So a character's or
// a mob's root group registers here while mounted, and the sky light sweeps
// the roots now and then while shadows are on (`sweepShadowCasters`),
// flagging their solid meshes: not the glowing, see-through or unlit ones
// (health bars, auras, flames, eyes' sparkles) nor the tiny ones (a face's
// features), and never a mesh marked `userData.noShadow`; a body fading in
// or dissolving throws none while it is see-through. A mesh's shape is
// judged once and remembered.

import type { Material, Mesh, Object3D } from "three";

/** Meshes smaller than this (their geometry's bounding radius) never cast. */
export const SHADOW_CASTER_MIN_RADIUS = 0.05 as const satisfies number;
/** Seconds between sweeps of the registered roots. */
export const SHADOW_CASTER_SWEEP_SECONDS = 0.5 as const satisfies number;

const roots = new Set<Object3D>();
const eligibility = new WeakMap<Mesh, boolean>();

/** Register a character's or mob's root while it is mounted; returns the unregister. */
export function registerShadowCasterRoot(root: Object3D): () => void {
  roots.add(root);
  return (): void => {
    roots.delete(root);
  };
}

/** How many roots are registered (for tests and the perf report). */
export function countShadowCasterRoots(): number {
  return roots.size;
}

function isLitMaterial(material: Material): boolean {
  return (material as Material & { isMeshBasicMaterial?: boolean }).isMeshBasicMaterial !== true;
}

function isSolidMaterial(material: Material): boolean {
  return !material.transparent && material.visible;
}

/**
 * Whether a mesh could ever throw a shadow: lit (not a glow), big enough,
 * not opted out. Remembered per mesh.
 */
function isShadowCasterShape(mesh: Mesh): boolean {
  if (mesh.userData.noShadow === true) {
    return false;
  }
  const materials: Material[] = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  if (materials.length === 0 || !materials.every(isLitMaterial)) {
    return false;
  }
  const geometry = mesh.geometry;
  if (!geometry) {
    return false;
  }
  if (!geometry.boundingSphere) {
    geometry.computeBoundingSphere();
  }
  return (geometry.boundingSphere?.radius ?? 0) >= SHADOW_CASTER_MIN_RADIUS;
}

/**
 * Whether a mesh throws a shadow now: a caster's shape, and solid — a body
 * fading in or dissolving (see-through for the while) throws none.
 */
export function isShadowCasterMesh(mesh: Mesh): boolean {
  let shape: boolean | undefined = eligibility.get(mesh);
  if (shape === undefined) {
    shape = isShadowCasterShape(mesh);
    eligibility.set(mesh, shape);
  }
  if (!shape) {
    return false;
  }
  return Array.isArray(mesh.material) ? mesh.material.every(isSolidMaterial) : isSolidMaterial(mesh.material);
}

function flagMesh(object: Object3D, cast: boolean): void {
  const mesh = object as Mesh;
  if (!mesh.isMesh) {
    return;
  }
  if (isShadowCasterMesh(mesh)) {
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
  } else if (eligibility.get(mesh) === true) {
    // A caster gone see-through for a moment
    mesh.castShadow = false;
  }
}

const flagCasting = (object: Object3D): void => flagMesh(object, true);
const flagReceiving = (object: Object3D): void => flagMesh(object, false);

/**
 * Flag every eligible mesh under the registered roots: casting when `cast`
 * (the quality lets characters cast), always receiving.
 */
export function sweepShadowCasters(cast: boolean): void {
  const flag = cast ? flagCasting : flagReceiving;
  for (const root of roots) {
    root.traverse(flag);
  }
}
