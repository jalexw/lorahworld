"use client";

// MoonRenderer.tsx
//
// The moon: a pixel-art disc (textures/moon-sprite.ts) on the sky sphere
// round the camera, where the atmosphere frame puts it (`moon_direction` —
// the sun's path a share of a day behind the sun), with a soft additive
// glow behind it. Only the part the sun lights shows (`moon-material.ts`):
// the terminator sweeps across the disc through the cycle, the waxing moon
// lit on its sunward side and the waning moon on the other, and the unlit
// part is filled with the sky behind it (`sky-color-toward.ts`) so it hides
// the stars without showing. It shows as strongly as the frame's
// `moon_visibility` (pale by day, gone under cloud, under water and in
// worlds without an open sky), sinks out of sight below the horizon like
// the sun, warms to amber near it, and turns deep red on a blood moon. Both
// sprites are hidden outright while the moon cannot be seen.

import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  Color,
  Matrix4,
  Mesh,
  PlaneGeometry,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  Vector3,
} from "three";
import { createPixelTexture } from "@/game/world/textures/texture-factory";
import {
  MOON_GLOW_CENTER_ALPHA,
  MOON_GLOW_COLOR_SRGB,
  renderMoonDiscSprite,
  renderMoonGlowSprite,
} from "@/game/world/textures/moon-sprite";
import { atmosphereFrame } from "../atmosphere-frame-instance";
import { moveToward } from "../atmosphere-easing";
import { getSunHorizonFade } from "../celestial-sphere";
import { MOON_DISC_RENDER_ORDER, MOON_GLOW_RENDER_ORDER, SKY_DEPTH_TEST, SKY_DISTANCE } from "../sky-layer";
import { createMoonMaterial } from "./moon-material";
import {
  MOON_DISC_ANGULAR_SIZE,
  MOON_GLOW_ANGULAR_SIZE,
  getMoonDarkSideCover,
  getMoonGlowOpacity,
  writeMoonDiscFrame,
  writeMoonTint,
  writeSunInMoonDiscFrame,
} from "./moon-shading";
import { writeSkyColorToward } from "./sky-color-toward";

extend({ Mesh, Sprite });

/**
 * How much of the disc's pattern (in linear light) shows faintly in its
 * unlit part: about a tenth of the way to the lit disc on screen.
 */
export const MOON_EARTHSHINE = 0.012 as const satisfies number;
/** How fast the blood moon's red comes and goes (per second), e.g. on a `/time` jump. */
export const BLOOD_MOON_EASE_PER_SECOND = 0.8 as const satisfies number;

// Scratch space for the frame loop, so it allocates nothing
const right = new Vector3();
const up = new Vector3();
const toward = new Vector3();
const basis = new Matrix4();
const tint: [number, number, number] = [1, 1, 1];
const tintColor = new Color();
const darkSrgb = { r: 0, g: 0, b: 0 };

function MoonRenderer(): ReactElement {
  const discRef = useRef<Mesh>(null);
  const glowRef = useRef<Sprite>(null);
  const bloodRef = useRef<number>(0);
  const geometry = useMemo(() => new PlaneGeometry(1, 1), []);
  const discMaterial = useMemo(
    () => createMoonMaterial(createPixelTexture(renderMoonDiscSprite(), { wrap: "clamp", mipmaps: false })),
    [],
  );
  const glowMaterial = useMemo(
    () =>
      new SpriteMaterial({
        map: createPixelTexture(renderMoonGlowSprite(), { wrap: "clamp", mipmaps: false }),
        transparent: false,
        blending: AdditiveBlending,
        depthTest: SKY_DEPTH_TEST,
        depthWrite: false,
        fog: false,
        toneMapped: false,
      }),
    [],
  );
  useEffect(
    () => (): void => {
      geometry.dispose();
      discMaterial.uniforms.uMap.value?.dispose();
      discMaterial.dispose();
      glowMaterial.map?.dispose();
      glowMaterial.dispose();
    },
    [geometry, discMaterial, glowMaterial],
  );

  useFrame(({ camera }, delta) => {
    const disc = discRef.current;
    const glow = glowRef.current;
    if (!disc || !glow) {
      return;
    }
    const frame = atmosphereFrame;
    const moon = frame.moon_direction;
    bloodRef.current = moveToward(
      bloodRef.current,
      frame.blood_moon ? 1 : 0,
      1 - Math.exp(-BLOOD_MOON_EASE_PER_SECOND * Math.max(0, delta)),
    );
    const visibility: number = Math.min(1, Math.max(0, frame.moon_visibility * (1 - frame.sky_occlusion)));
    const opacity: number = visibility * getSunHorizonFade(moon.y);
    if (opacity <= 0.005) {
      disc.visible = glow.visible = false;
      return;
    }
    disc.visible = true;
    const glowOpacity: number = getMoonGlowOpacity(opacity, frame.moon_illumination, frame.daylight);
    glow.visible = glowOpacity > 0.005;

    disc.position.set(
      camera.position.x + moon.x * SKY_DISTANCE,
      camera.position.y + moon.y * SKY_DISTANCE,
      camera.position.z + moon.z * SKY_DISTANCE,
    );
    glow.position.copy(disc.position);
    writeMoonDiscFrame(moon, right, up, toward);
    disc.quaternion.setFromRotationMatrix(basis.makeBasis(right, up, toward));

    writeMoonTint(moon.y, bloodRef.current, tint);
    tintColor.setRGB(tint[0], tint[1], tint[2], SRGBColorSpace);
    glowMaterial.color.copy(tintColor);
    glowMaterial.opacity = glowOpacity;

    const u = discMaterial.uniforms;
    writeSunInMoonDiscFrame(frame.sun_direction, right, up, toward, u.uSunLocal.value);
    u.uLitTint.value.copy(tintColor);
    u.uOpacity.value = opacity;
    u.uDarkOpacity.value =
      opacity * getMoonDarkSideCover(frame.star_visibility * (1 - frame.sky_occlusion));
    u.uEarthshine.value = MOON_EARTHSHINE;
    // The unlit part takes the sky behind it, and the glow added over that —
    // added the way the blending adds it, to the sky's output (sRGB) color
    const dark: Color = writeSkyColorToward(frame, moon, u.uDarkColor.value);
    if (glow.visible) {
      const add: number = MOON_GLOW_CENTER_ALPHA * glowOpacity;
      dark.getRGB(darkSrgb, SRGBColorSpace);
      dark.setRGB(
        darkSrgb.r + MOON_GLOW_COLOR_SRGB[0] * tint[0] * add,
        darkSrgb.g + MOON_GLOW_COLOR_SRGB[1] * tint[1] * add,
        darkSrgb.b + MOON_GLOW_COLOR_SRGB[2] * tint[2] * add,
        SRGBColorSpace,
      );
    }
  });

  return (
    <>
      <sprite
        ref={glowRef}
        material={glowMaterial}
        scale={MOON_GLOW_ANGULAR_SIZE * SKY_DISTANCE}
        renderOrder={MOON_GLOW_RENDER_ORDER}
        frustumCulled={false}
        visible={false}
      />
      <mesh
        ref={discRef}
        geometry={geometry}
        material={discMaterial}
        scale={MOON_DISC_ANGULAR_SIZE * SKY_DISTANCE}
        renderOrder={MOON_DISC_RENDER_ORDER}
        frustumCulled={false}
        visible={false}
      />
    </>
  );
}

export { MoonRenderer };
export default MoonRenderer;
