"use client";

// ShaderWarmup.tsx
//
// Compiles, while the game loads, the shaders of everything that can show
// up mid-game with materials of its own — so the first goblin camp, wizard,
// fireball or campfire costs nothing when it arrives. three.js compiles a
// material's shader the first frame it is drawn, on the main thread, and a
// garrison arriving could mean several at once (tens to hundreds of
// milliseconds each on some platforms). Programs are keyed by material
// settings, not by material, so compiling one of each look is enough; the
// retained programs (see `retain-shader-programs.ts`) then outlive the
// warm-up's own materials.

import { useRef, useState, type ReactElement } from "react";
import { extend, useFrame, useThree } from "@react-three/fiber";
import { Group } from "three";
import { measurePerf } from "@/game/perf/frame-profiler-instance";
import {
  createPointLightRegistry,
  PointLightPoolContext,
} from "@/game/world/lights/point-light-registry";
import ShaderWarmupContent from "./ShaderWarmupContent";
import { retainRendererShaderPrograms } from "./ShaderProgramRetainer";

extend({ Group });

/**
 * Frames to wait before compiling, so the scene is set up the way it is
 * drawn while playing: fog (part of every lit shader) is assigned by the
 * atmosphere's first frame, and the point light pool is mounted.
 */
const SETTLE_FRAMES = 2 as const satisfies number;

/** Give up waiting for parallel compiles after this long and move on. */
const WARMUP_TIMEOUT_MS = 15_000 as const satisfies number;

// The warm-up's staffs and fireballs must not borrow the scene's lights
const MUTED_LIGHTS = createPointLightRegistry();

type WarmupPhase = "settling" | "compiling" | "done";

/** Mounted once in the game canvas; renders nothing once the warm-up is done. */
export default function ShaderWarmup(): ReactElement | null {
  const gl = useThree((state) => state.gl);
  const groupRef = useRef<Group | null>(null);
  const framesRef = useRef<number>(0);
  const phaseRef = useRef<WarmupPhase>("settling");
  const [done, setDone] = useState<boolean>(false);

  useFrame(({ scene, camera }): void => {
    const group = groupRef.current;
    if (phaseRef.current !== "settling" || !group) {
      return;
    }
    framesRef.current += 1;
    if (framesRef.current < SETTLE_FRAMES || !scene.fog) {
      return;
    }
    phaseRef.current = "compiling";
    const compiled: Promise<unknown> = measurePerf("shaders.warmup", () =>
      gl.compileAsync(group, camera, scene),
    );
    const timeout = new Promise<void>((resolve) => {
      setTimeout(resolve, WARMUP_TIMEOUT_MS);
    });
    void Promise.race([compiled, timeout]).then((): void => {
      retainRendererShaderPrograms(gl);
      phaseRef.current = "done";
      setDone(true);
    });
  });

  if (done) {
    return null;
  }
  return (
    <PointLightPoolContext.Provider value={MUTED_LIGHTS}>
      <group ref={groupRef} visible={false}>
        <ShaderWarmupContent />
      </group>
    </PointLightPoolContext.Provider>
  );
}
