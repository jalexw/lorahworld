"use client";

// SunRenderer.tsx
//
// The sun: a pixel-art disc with a glow around it (textures/sun-sprite.ts),
// both camera-facing sprites on the sky sphere around the camera, placed by
// the world's time of day — rising in the east, highest in the south at
// noon, setting in the west (celestial-sphere.ts). The glow is added onto
// the sky, brightening it toward the sun; the disc is drawn over it. The
// atmosphere hands in how strongly the sun shows (0 under cloud and in worlds
// without an open sky); on top of that it sinks out of sight below the
// horizon and warms to orange as it nears it. Hidden outright when it cannot
// be seen, so a night-time or underground world costs nothing to draw.

import { useEffect, useMemo, useRef, type ReactElement, type RefObject } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  CustomBlending,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  type Blending,
} from "three";
import { createPixelTexture } from "@/game/world/textures/texture-factory";
import type { IPixelImage } from "@/game/world/textures/pixel-textures";
import { renderSunDiscSprite, renderSunGlowSprite } from "@/game/world/textures/sun-sprite";
import { getSunDirection, getSunHorizonFade, getSunTint } from "./celestial-sphere";
import { SKY_DISTANCE, SUN_DISC_RENDER_ORDER, SUN_GLOW_RENDER_ORDER } from "./sky-layer";

extend({ Sprite });

/** How wide the sun's disc looks, as an angle across the sky in radians. */
export const SUN_DISC_ANGULAR_SIZE = 0.095 as const satisfies number;
/** How wide its glow reaches, as an angle across the sky in radians. */
export const SUN_GLOW_ANGULAR_SIZE = 0.24 as const satisfies number;

export interface SunRendererProps {
  /** The world's time-of-day phase (0 sunrise, 0.25 noon, 0.5 sunset, 0.75 midnight). */
  phaseRef: RefObject<number>;
  /** 0..1, eased by the atmosphere: how strongly the sun shows. */
  visibilityRef: RefObject<number>;
}

/**
 * A material for one of the sun's sprites, drawn first in the opaque pass,
 * behind the world (see sky-layer.ts). The glow blends additively; the disc
 * uses CustomBlending with three's default factors — ordinary alpha blending,
 * but without the opaque pass forcing its alpha to 1.
 */
function createSunSpriteMaterial(image: IPixelImage, blending: Blending): SpriteMaterial {
  return new SpriteMaterial({
    map: createPixelTexture(image, { wrap: "clamp", mipmaps: false }),
    transparent: false,
    blending,
    depthTest: false,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
}

function disposeSunSpriteMaterial(material: SpriteMaterial): void {
  material.map?.dispose();
  material.dispose();
}

function SunRenderer({ phaseRef, visibilityRef }: SunRendererProps): ReactElement {
  const glowRef = useRef<Sprite>(null);
  const discRef = useRef<Sprite>(null);
  const glowMaterial = useMemo(
    () => createSunSpriteMaterial(renderSunGlowSprite(), AdditiveBlending),
    [],
  );
  const discMaterial = useMemo(
    () => createSunSpriteMaterial(renderSunDiscSprite(), CustomBlending),
    [],
  );
  useEffect(
    () => (): void => {
      disposeSunSpriteMaterial(glowMaterial);
      disposeSunSpriteMaterial(discMaterial);
    },
    [glowMaterial, discMaterial],
  );

  useFrame(({ camera }) => {
    const glow = glowRef.current;
    const disc = discRef.current;
    if (!glow || !disc) {
      return;
    }
    const [x, y, z] = getSunDirection(phaseRef.current ?? 0);
    const visibility: number = Math.min(1, Math.max(0, visibilityRef.current ?? 0));
    const opacity: number = visibility * getSunHorizonFade(y);
    const visible: boolean = opacity > 0.005;
    glow.visible = disc.visible = visible;
    if (!visible) {
      return;
    }
    const [r, g, b] = getSunTint(y);
    for (const material of [glowMaterial, discMaterial]) {
      material.opacity = opacity;
      material.color.setRGB(r, g, b, SRGBColorSpace);
    }
    glow.position.set(
      camera.position.x + x * SKY_DISTANCE,
      camera.position.y + y * SKY_DISTANCE,
      camera.position.z + z * SKY_DISTANCE,
    );
    disc.position.copy(glow.position);
  });

  return (
    <>
      <sprite
        ref={glowRef}
        material={glowMaterial}
        scale={SUN_GLOW_ANGULAR_SIZE * SKY_DISTANCE}
        renderOrder={SUN_GLOW_RENDER_ORDER}
        frustumCulled={false}
        visible={false}
      />
      <sprite
        ref={discRef}
        material={discMaterial}
        scale={SUN_DISC_ANGULAR_SIZE * SKY_DISTANCE}
        renderOrder={SUN_DISC_RENDER_ORDER}
        frustumCulled={false}
        visible={false}
      />
    </>
  );
}

export { SunRenderer };
export default SunRenderer;
