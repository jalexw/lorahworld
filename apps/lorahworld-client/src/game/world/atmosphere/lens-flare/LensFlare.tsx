"use client";

// LensFlare.tsx
//
// The sun's lens flare: a glow and a burst of rays on the sun and a string
// of ghosts along the line from it through the middle of the view
// (`lens-flare-elements.ts`), added onto the finished frame. It shows as
// much as the sun does — nothing under cloud, under water or in a world
// without a sun, warm when the sun is low — and as much as the camera
// sees of it: the terrain, the blocks and the clouds in the way put it out
// (`lens-flare-occlusion.ts`), and it fades as the sun leaves the frame.
// One instanced draw call, hidden (and tracing nothing) while there is no
// flare to show; the game menu's Graphics → Lens Flare turns it off.

import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  PlaneGeometry,
  SRGBColorSpace,
  Vector3,
} from "three";
import { getBlockTypeDefinition } from "@lorahworld/common/Blocks";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import useGraphicsSettingsStore from "@/stores/useGraphicsSettingsStore";
import { getBlockAtCell } from "@/stores/useBlocksStore";
import { doesBlockShapeCastShadow } from "@/game/world/blocks/block-appearance";
import terrainOnlySampler from "@/game/world/terrain/terrain-only-sampler";
import { createPixelTexture } from "@/game/world/textures/texture-factory";
import { getCloudField } from "@/game/world/textures/cloud-field-texture";
import { LENS_FLARE_SPRITES, renderLensFlareAtlas } from "@/game/world/textures/lens-flare-sprites";
import { atmosphereFrame } from "../atmosphere-frame-instance";
import { getSunHorizonFade, getSunTint } from "../celestial-sphere";
import { SUN_DISC_ANGULAR_SIZE } from "../SunRenderer";
import { isCloudCellClouded } from "../weather/clouds/cloud-cell-lookup";
import { getCloudDrift, type ICloudDrift } from "../weather/clouds/cloud-drift";
import { LENS_FLARE_ELEMENTS } from "./lens-flare-elements";
import {
  getLensFlareElementAlong,
  getLensFlareElementOpacity,
  getLensFlareFraming,
  getLensFlareShine,
  type ILensFlareSky,
} from "./lens-flare-layout";
import { createLensFlareMaterial } from "./lens-flare-material";
import type { ILensFlareWorld } from "./lens-flare-occlusion";
import {
  advanceLensFlareVisibility,
  createLensFlareVisibility,
  resetLensFlareVisibility,
} from "./lens-flare-visibility";

extend({ InstancedMesh });

/** Drawn last of all: over the world, the sky and every see-through thing. */
export const LENS_FLARE_RENDER_ORDER = 10_000 as const satisfies number;

/** Below this the flare is not worth a draw call. */
const MIN_INTENSITY = 0.004 as const satisfies number;

/** Whether the block in a cell would hide the sun: the shapes that throw shadows do. */
function hidesTheSun(x: number, y: number, z: number): boolean {
  const block = getBlockAtCell(x, y, z);
  return !!block && doesBlockShapeCastShadow(getBlockTypeDefinition(block.block_type).shape);
}

function createLensFlareGeometry(): PlaneGeometry {
  const quad = new PlaneGeometry(2, 2);
  const count: number = LENS_FLARE_ELEMENTS.length;
  const along = new Float32Array(count);
  const size = new Float32Array(count);
  const sprite = new Float32Array(count);
  const color = new Float32Array(count * 3);
  const tint = new Color();
  LENS_FLARE_ELEMENTS.forEach((element, index) => {
    along[index] = getLensFlareElementAlong(element);
    size[index] = element.size;
    sprite[index] = LENS_FLARE_SPRITES.indexOf(element.sprite);
    tint.set(element.color).toArray(color, index * 3);
  });
  quad.setAttribute("aAlong", new InstancedBufferAttribute(along, 1));
  quad.setAttribute("aSize", new InstancedBufferAttribute(size, 1));
  quad.setAttribute("aSprite", new InstancedBufferAttribute(sprite, 1));
  quad.setAttribute("aColor", new InstancedBufferAttribute(color, 3));
  const opacity = new InstancedBufferAttribute(new Float32Array(count), 1);
  opacity.setUsage(DynamicDrawUsage);
  quad.setAttribute("aOpacity", opacity);
  return quad;
}

function LensFlare(): ReactElement {
  const meshRef = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => createLensFlareGeometry(), []);
  const material = useMemo(
    () => createLensFlareMaterial(createPixelTexture(renderLensFlareAtlas(), { wrap: "clamp", mipmaps: false })),
    [],
  );
  const state = useMemo(() => {
    const drift: ICloudDrift = { x: 0, z: 0 };
    const world: ILensFlareWorld = {
      isOccluderAt: hidesTheSun,
      sampleTerrainHeight: () => 0,
      isCloudedAt: (x: number, z: number): boolean =>
        isCloudCellClouded(getCloudField(), drift, atmosphereFrame.cloud_cover, x, z),
    };
    const sky: ILensFlareSky = { sun_visibility: 0, sky_occlusion: 0, horizon_fade: 0, haze: 0, underwater: false };
    return {
      drift,
      world,
      sky,
      visibility: createLensFlareVisibility(),
      view: new Vector3(),
      tint: new Color(),
      eye: [0, 0, 0] as [number, number, number],
      toward_sun: [0, 0, 0] as [number, number, number],
    };
  }, []);

  useEffect(
    () => (): void => {
      geometry.dispose();
      material.uniforms.uAtlas.value.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useFrame(({ camera, size }, delta) => {
    const mesh = meshRef.current;
    if (!mesh) {
      return;
    }
    const frame = atmosphereFrame;
    const sun = frame.sun_direction;
    const sky = state.sky;
    sky.sun_visibility = frame.sun_visibility;
    sky.sky_occlusion = frame.sky_occlusion;
    sky.horizon_fade = getSunHorizonFade(sun.y);
    sky.haze = frame.haze;
    sky.underwater = frame.underwater;
    const shine: number = getLensFlareShine(useGraphicsSettingsStore.getState().lensFlare, sky);
    // Where the sun is in the view (the camera's of a frame ago, near enough for a fade)
    const view = state.view.copy(sun).transformDirection(camera.matrixWorldInverse);
    const in_front: boolean = view.z < -1e-4;
    const projection = camera.projectionMatrix.elements;
    const sun_x: number = in_front ? (projection[0]! * view.x) / -view.z : 0;
    const sun_y: number = in_front ? (projection[5]! * view.y) / -view.z : 0;
    const lit: number = shine * getLensFlareFraming(sun_x, sun_y, in_front);
    if (lit <= MIN_INTENSITY) {
      mesh.visible = false;
      resetLensFlareVisibility(state.visibility);
      return;
    }
    measurePerf("sky.lensFlare", (): void => {
      state.world.sampleTerrainHeight = terrainOnlySampler();
      getCloudDrift(frame.world_time_ms, frame.world_seed, state.drift);
      const seen: number = advanceLensFlareVisibility(
        state.visibility,
        camera.position.toArray(state.eye),
        sun.toArray(state.toward_sun),
        SUN_DISC_ANGULAR_SIZE / 2,
        state.world,
        delta,
      );
      const intensity: number = lit * seen;
      mesh.visible = intensity > MIN_INTENSITY;
      if (!mesh.visible) {
        return;
      }
      const opacity = geometry.getAttribute("aOpacity") as InstancedBufferAttribute;
      LENS_FLARE_ELEMENTS.forEach((element, index) => {
        opacity.setX(index, getLensFlareElementOpacity(element, sun_x, sun_y, intensity));
      });
      opacity.needsUpdate = true;
      const uniforms = material.uniforms;
      uniforms.uSunDirection.value.copy(sun);
      uniforms.uAspect.value = size.height > 0 ? size.width / size.height : 1;
      const [r, g, b] = getSunTint(sun.y);
      state.tint.setRGB(r, g, b, SRGBColorSpace);
      uniforms.uTint.value.set(state.tint.r, state.tint.g, state.tint.b);
    });
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, LENS_FLARE_ELEMENTS.length]}
      frustumCulled={false}
      renderOrder={LENS_FLARE_RENDER_ORDER}
      visible={false}
    />
  );
}

export { LensFlare };
export default LensFlare;
