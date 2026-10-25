"use client";

// LightningBoltRenderer.tsx
//
// Lightning bolts in a storm. Each frame asks the shared strike schedule
// (`lightning-strike-tracker.ts`) for the strikes since the last frame —
// the same strikes, at the same moments, as every other client and as the
// sky's flash and the thunder — and hands each to one of a few bolt slots:
// a jagged bolt shaped by the strike's seed, from the clouds' undersides
// down past the ground at the strike's bearing and distance from the camera
// (fixed there for the strike, turned to face the viewer), flickering with
// the flash's own profile for the flash's duration. Hidden, every slot, the
// rest of the time.

import { useEffect, useMemo, useRef, type ReactElement } from "react";
import { extend, useFrame } from "@react-three/fiber";
import { Mesh, Vector3, type BufferGeometry, type Camera } from "three";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import { atmosphereFrame } from "../../atmosphere-frame-instance";
import { LIGHTNING_FLASH_MS, type ILightningStrike } from "../../lightning";
import { LIGHTNING_BOLT_RENDER_ORDER } from "../../sky-layer";
import { CLOUD_BASE_HEIGHT } from "../clouds/cloud-layer";
import { buildLightningBoltShape } from "./lightning-bolt-shape";
import {
  getLightningBoltIntensity,
  getLightningBoltWidth,
  getLightningFootHeight,
  getLightningReach,
} from "./lightning-bolt-look";
import { createLightningBoltGeometry, writeLightningBoltGeometry } from "./lightning-bolt-geometry";
import { createLightningBoltMaterial, type LightningBoltMaterial } from "./lightning-bolt-material";
import { createLightningStrikeTracker, takeNewLightningStrikes } from "./lightning-strike-tracker";

extend({ Mesh });

/** Bolts that can show at once (strikes rarely overlap). */
export const LIGHTNING_BOLT_SLOTS = 3 as const satisfies number;

const NO_STRIKES: readonly ILightningStrike[] = Object.freeze([]);

interface IBoltSlot {
  readonly geometry: BufferGeometry;
  readonly material: LightningBoltMaterial;
  strike: ILightningStrike | null;
  /** Where the bolt's foot stands in the world for this strike. */
  readonly anchor: Vector3;
}

function startBolt(slot: IBoltSlot, strike: ILightningStrike, camera: Camera): void {
  const foot: number = getLightningFootHeight(atmosphereFrame.camera_ground_height, camera.position.y);
  const height: number = Math.max(10, CLOUD_BASE_HEIGHT - foot);
  slot.strike = strike;
  slot.anchor.set(
    camera.position.x + Math.cos(strike.heading) * strike.distance,
    foot,
    camera.position.z + Math.sin(strike.heading) * strike.distance,
  );
  writeLightningBoltGeometry(
    slot.geometry,
    buildLightningBoltShape(strike.shape_seed, height),
    getLightningBoltWidth(strike.distance),
    height,
  );
}

function hasActiveBolt(slots: readonly IBoltSlot[]): boolean {
  for (const slot of slots) {
    if (slot.strike) {
      return true;
    }
  }
  return false;
}

/** The slot a new strike takes: a free one, else the one whose strike is oldest. */
function pickSlot(slots: readonly IBoltSlot[]): IBoltSlot {
  let best: IBoltSlot = slots[0]!;
  for (const slot of slots) {
    if (!slot.strike) {
      return slot;
    }
    if (best.strike && slot.strike.at_ms < best.strike.at_ms) {
      best = slot;
    }
  }
  return best;
}

function LightningBoltRenderer(): ReactElement {
  const meshRefs = useRef<(Mesh | null)[]>([]);
  const tracker = useMemo(() => createLightningStrikeTracker(), []);
  const slots = useMemo(
    (): IBoltSlot[] =>
      Array.from({ length: LIGHTNING_BOLT_SLOTS }, () => ({
        geometry: createLightningBoltGeometry(),
        material: createLightningBoltMaterial(),
        strike: null,
        anchor: new Vector3(),
      })),
    [],
  );
  useEffect(
    () => (): void => {
      for (const slot of slots) {
        slot.geometry.dispose();
        slot.material.dispose();
      }
    },
    [slots],
  );

  useFrame(({ camera }) => {
    const frame = atmosphereFrame;
    const rate: number = frame.look.lightning_per_minute;
    const strikes = frame.has_world_clock
      ? takeNewLightningStrikes(tracker, frame.world_time_ms, rate, frame.world_seed)
      : NO_STRIKES;
    if (strikes.length === 0 && !hasActiveBolt(slots)) {
      return;
    }
    measurePerf("weather.lightning", (): void => {
      for (const strike of strikes) {
        startBolt(pickSlot(slots), strike, camera);
      }
      // Bolts ease in and out with the storm, and dim through haze and water
      const storm: number = rate > 0 ? Math.min(1, frame.lightning_per_minute / rate) : 0;
      slots.forEach((slot, index) => {
        const mesh = meshRefs.current[index];
        const strike = slot.strike;
        if (!mesh || !strike) {
          return;
        }
        const since: number = frame.world_time_ms - strike.at_ms;
        if (since < 0 || since >= LIGHTNING_FLASH_MS) {
          slot.strike = null;
          mesh.visible = false;
          return;
        }
        const intensity: number =
          getLightningBoltIntensity(strike, since) *
          storm *
          (1 - frame.sky_occlusion) *
          (1 - 0.5 * frame.haze * getLightningReach(strike));
        mesh.visible = intensity > 0.003;
        slot.material.uniforms.uIntensity.value = intensity;
        mesh.position.copy(slot.anchor);
        mesh.rotation.y = Math.atan2(camera.position.x - slot.anchor.x, camera.position.z - slot.anchor.z);
      });
    });
  });

  return (
    <>
      {slots.map((slot, index) => (
        <mesh
          key={index}
          ref={(mesh: Mesh | null): void => {
            meshRefs.current[index] = mesh;
          }}
          geometry={slot.geometry}
          material={slot.material}
          renderOrder={LIGHTNING_BOLT_RENDER_ORDER}
          frustumCulled={false}
          visible={false}
        />
      ))}
    </>
  );
}

export { LightningBoltRenderer };
export default LightningBoltRenderer;
