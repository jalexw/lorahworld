"use client";

// ContactShadows.tsx
//
// The soft dark patch under every character, NPC and mob — what stands
// them on the ground whether or not the sun's real shadows are drawn (see
// `contact-shadow-placement.ts`). One instanced quad for all of them: each
// frame the registered bodies (`contact-shadow-bodies.ts`) are placed on
// the terrain or the block under their feet and written as instances, so
// it is one draw call however many there are. Always mounted (the shader
// warm-up compiles it), drawing nothing while no body is in sight.

import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import {
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import useAppliedShadowsStore from "@/stores/useAppliedShadowsStore";
import useGraphicsSettingsStore from "@/stores/useGraphicsSettingsStore";
import { SHADOW_QUALITY_SETTINGS } from "@/lib/GraphicsSettings";
import { isSolidBlockAtCell } from "@/game/world/camera-collision-world";
import terrainOnlySampler from "@/game/world/terrain/terrain-only-sampler";
import { atmosphereFrame } from "@/game/world/atmosphere/atmosphere-frame-instance";
import { sceneLighting } from "@/game/world/atmosphere/scene-lighting";
import {
  advanceContactShadowStrength,
  contactShadowBodies,
  isShownInScene,
} from "./contact-shadow-bodies";
import { createContactShadowMaterial } from "./contact-shadow-material";
import {
  createContactShadowPlacement,
  placeContactShadow,
  type IContactShadowWorld,
} from "./contact-shadow-placement";
import { resolveContactShadowStrength } from "./contact-shadow-strength";

extend({ InstancedMesh });

/** The most contact shadows drawn at once (bodies beyond it go without). */
export const MAX_CONTACT_SHADOWS = 96 as const satisfies number;

/** Drawn before the rest of the see-through things (the water over a wading body's shadow). */
export const CONTACT_SHADOW_RENDER_ORDER = -1 as const satisfies number;

const UP: Readonly<Vector3> = new Vector3(0, 1, 0);

function ContactShadows(): ReactElement {
  const meshRef = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => {
    // A 2 × 2 quad lying flat, facing up: an instance's scale is its radius
    const quad = new PlaneGeometry(2, 2);
    quad.rotateX(-Math.PI / 2);
    const opacity = new InstancedBufferAttribute(new Float32Array(MAX_CONTACT_SHADOWS), 1);
    opacity.setUsage(DynamicDrawUsage);
    quad.setAttribute("aOpacity", opacity);
    return quad;
  }, []);
  const material = useMemo(() => createContactShadowMaterial(), []);
  const scratch = useMemo(
    () => ({
      placement: createContactShadowPlacement(),
      world: { sampleTerrainHeight: () => 0, isSolidBlockAt: isSolidBlockAtCell } as IContactShadowWorld,
      feet: new Vector3(),
      position: new Vector3(),
      normal: new Vector3(),
      scale: new Vector3(),
      quaternion: new Quaternion(),
      matrix: new Matrix4(),
    }),
    [],
  );

  useEffect(() => {
    meshRef.current?.instanceMatrix.setUsage(DynamicDrawUsage);
    return (): void => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame(({ camera }, delta) => {
    const mesh = meshRef.current;
    if (!mesh) {
      return;
    }
    measurePerf("shadows.contact", (): void => {
      material.uniforms.uStrength.value = resolveContactShadowStrength({
        shadows_on: useAppliedShadowsStore.getState().applied,
        characters_cast:
          SHADOW_QUALITY_SETTINGS[useGraphicsSettingsStore.getState().shadowQuality].characters_cast,
        shadow_strength: sceneLighting.shadow_strength,
      });
      scratch.world.sampleTerrainHeight = terrainOnlySampler();
      const opacities = geometry.getAttribute("aOpacity") as InstancedBufferAttribute;
      // Nothing past the fog's far edge can be seen
      const reach: number = Number.isFinite(atmosphereFrame.fog_far) ? atmosphereFrame.fog_far : Infinity;
      let count: number = 0;
      for (const body of contactShadowBodies()) {
        const strength: number = advanceContactShadowStrength(body, delta);
        if (count >= MAX_CONTACT_SHADOWS || strength <= 0 || !isShownInScene(body.root)) {
          continue;
        }
        const feet = body.root.getWorldPosition(scratch.feet);
        if (Math.hypot(feet.x - camera.position.x, feet.z - camera.position.z) > reach) {
          continue;
        }
        const placed = placeContactShadow(feet.x, feet.y, feet.z, body.radius, scratch.world, scratch.placement);
        if (!placed.visible) {
          continue;
        }
        scratch.position.set(placed.x, placed.y, placed.z);
        scratch.normal.set(placed.normal_x, placed.normal_y, placed.normal_z);
        scratch.quaternion.setFromUnitVectors(UP, scratch.normal);
        scratch.scale.set(placed.radius, 1, placed.radius);
        mesh.setMatrixAt(count, scratch.matrix.compose(scratch.position, scratch.quaternion, scratch.scale));
        opacities.setX(count, placed.opacity * strength);
        count++;
      }
      mesh.count = count;
      mesh.visible = count > 0;
      if (count > 0) {
        mesh.instanceMatrix.needsUpdate = true;
        opacities.needsUpdate = true;
      }
    });
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, MAX_CONTACT_SHADOWS]}
      frustumCulled={false}
      renderOrder={CONTACT_SHADOW_RENDER_ORDER}
    />
  );
}

export { ContactShadows };
export default ContactShadows;
