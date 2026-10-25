// cloud-material.ts
//
// The clouds' material (its shaders are in `cloud-glsl.ts`). It is drawn on
// a sphere round the camera, in the sky layer (`../../sky-layer.ts`), and
// works out per pixel which cloud box the line of sight meets: it finds
// where the ray enters and leaves the cloud layer's slab, then steps through
// the cloud field's cells between those points (a 2D grid walk — no more
// than a few cells, as the slab is thin) until it reaches a clouded one. So
// the clouds are true blocky boxes with undersides, tops and sides seen in
// perspective, overhead and at the horizon alike, with no geometry and
// nothing written to depth.
//
// A box is shaded by the face the ray met — the sunlit top, the darker
// underside (darkest under the thick hearts of the clouds, read smoothly
// from the field blended between cells), the sides between, brighter toward
// the sun — plus a touch of each cell's own shade, then warmed by the dusk
// glow toward the sun, lit by the lightning flash (more toward the latest
// strike), faded toward the horizon colour and out with distance, greyed by
// the murk of rain and storms and hidden by fog. Colours come in three's
// linear working space; the output is converted like any other material's.

import {
  BackSide,
  Color,
  CustomBlending,
  OneFactor,
  OneMinusSrcAlphaFactor,
  ShaderMaterial,
  SrcAlphaFactor,
  Vector2,
  Vector3,
  ZeroFactor,
  type Texture,
} from "three";
import { CLOUD_FRAGMENT_SHADER, CLOUD_VERTEX_SHADER } from "./cloud-glsl";
import { SKY_DEPTH_TEST } from "../../sky-layer";

export interface ICloudUniforms {
  [uniform: string]: { value: unknown };
  /** The cloud field, read cell by cell and blended between cells (`textures/cloud-field-texture.ts`). */
  uCells: { value: Texture | null };
  uCellsSmooth: { value: Texture | null };
  /** The camera's place over the cloud field, in cells, wrapped into [0, field size). */
  uOrigin: { value: Vector2 };
  /** The camera's height over the clouds' undersides, in cells. */
  uHeight: { value: number };
  /** The rank under which a cell is clouded (`cloudCoverThreshold`). */
  uCover: { value: number };
  uTop: { value: Color };
  uBottom: { value: Color };
  uGlowColor: { value: Color };
  uGlowStrength: { value: number };
  uSunDirection: { value: Vector3 };
  uHorizon: { value: Color };
  uFogColor: { value: Color };
  uHaze: { value: number };
  /** The lightning flash's brightness, the latest strike's bearing (unit xz) and how much it favours it. */
  uFlash: { value: number };
  uFlashDirection: { value: Vector2 };
  uFlashFocus: { value: number };
  /** How strongly the clouds show, in [0, 1]. */
  uOpacity: { value: number };
}

export type CloudMaterial = ShaderMaterial & { uniforms: ICloudUniforms };

export function createCloudMaterial(cells: Texture | null = null, smooth: Texture | null = null): CloudMaterial {
  const uniforms: ICloudUniforms = {
    uCells: { value: cells },
    uCellsSmooth: { value: smooth },
    uOrigin: { value: new Vector2() },
    uHeight: { value: -5 },
    uCover: { value: 0 },
    uTop: { value: new Color() },
    uBottom: { value: new Color() },
    uGlowColor: { value: new Color() },
    uGlowStrength: { value: 0 },
    uSunDirection: { value: new Vector3(0, 1, 0) },
    uHorizon: { value: new Color() },
    uFogColor: { value: new Color() },
    uHaze: { value: 0 },
    uFlash: { value: 0 },
    uFlashDirection: { value: new Vector2(1, 0) },
    uFlashFocus: { value: 0 },
    uOpacity: { value: 0 },
  };
  return new ShaderMaterial({
    uniforms,
    vertexShader: CLOUD_VERTEX_SHADER,
    fragmentShader: CLOUD_FRAGMENT_SHADER,
    // Seen from inside, drawn in the sky layer behind the world (see sky-layer.ts):
    // ordinary alpha blending over the sky (CustomBlending, as the opaque
    // pass would switch NormalBlending off) that leaves the frame's alpha be
    side: BackSide,
    transparent: false,
    blending: CustomBlending,
    blendSrc: SrcAlphaFactor,
    blendDst: OneMinusSrcAlphaFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
    depthTest: SKY_DEPTH_TEST,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  }) as CloudMaterial;
}
