"use client";

// ShaderWarmup.tsx
//
// Prepares, while the game loads, the shaders of everything that can show
// up mid-game with materials of its own — so the first goblin camp, wizard,
// fireball or campfire costs nothing when it arrives. three.js compiles a
// material's shader the first frame it is drawn, on the main thread, and a
// garrison arriving could mean several at once (hundreds of milliseconds
// each on some platforms). Programs are keyed by material settings and the
// scene's light counts, not by material, so one of each look, at each size
// the point light pool can take, is enough:
//
//   1. compile the scene — the hidden warm-up content included — at every
//      pool size (`compile-scene-programs.ts`);
//   2. wait for the driver to link them, then use each once, a few per
//      frame, so no first use blocks later;
//   3. draw the content, shrunk to nothing in front of the camera, for a
//      few frames at each pool size, so the GPU side of a first draw
//      happens now too;
//   4. unmount — the retained programs (`retain-shader-programs.ts`)
//      outlive the warm-up's own materials — and, once react-three-fiber has
//      disposed of the content (in idle-priority tasks, one per geometry and
//      material: the next idle moment), tell the game view, which keeps the
//      loading screen up until then (`world-view/`). Told at the unmount,
//      the loading screen lifted with those disposals still queued, and
//      they ran through the first second of the arrival into the world.
//
// Shadows are part of every lit program's key too, so the warm-up compiles
// for a given shadow choice (`shadows`, switched on for the compile only —
// `withSceneShadows`) and reports when those programs are linked
// (`onCompiled`): `ShaderWarmupController` re-runs it whenever the graphics
// setting flips and only switches the scene once it has. Its content casts
// shadows, and the sky light redraws its map through the draws, so the
// shadow pass's own depth shaders are compiled here as well.

import {
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from "react";
import { extend, useFrame, useThree } from "@react-three/fiber";
import { Group, Vector3, type Mesh, type Object3D, type WebGLProgram } from "three";
import { countPerfEvent, measurePerf } from "@/game/perf/frame-profiler-instance";
import { scheduleIdleTask } from "@/lib/scheduleIdleTask";
import {
  createPointLightRegistry,
  PointLightPoolContext,
} from "@/game/world/lights/point-light-registry";
import { POINT_LIGHT_POOL_SIZES } from "@/game/world/lights/point-light-pool-activity";
import ShaderWarmupContent from "./ShaderWarmupContent";
import { retainRendererShaderPrograms } from "./ShaderProgramRetainer";
import {
  compileSceneForPointLightPool,
  finishProgramLinks,
  isProgramReady,
} from "./compile-scene-programs";
import {
  areSceneShadowsOn,
  requestSkyShadowRedraw,
  withSceneShadows,
} from "@/game/world/atmosphere/lights/scene-shadows";

extend({ Group });

/**
 * Frames to wait before compiling, so the scene is set up the way it is
 * drawn while playing: fog (part of every shader) is assigned by the
 * atmosphere's first frame, and the point light pool is mounted.
 */
const SETTLE_FRAMES = 2 as const satisfies number;

/** Stop waiting for parallel compiles after this long and use them anyway. */
const LINK_WAIT_TIMEOUT_MS = 10_000 as const satisfies number;

/** Main-thread time per frame spent using freshly linked programs. */
const FIRST_USE_BUDGET_MS = 8 as const satisfies number;

/** Frames drawn with the point light pool held at each of its sizes. */
const DRAW_FRAMES_PER_POOL_SIZE = 3 as const satisfies number;

/** The longest the warm-up waits for an idle moment after unmounting its content before it is done anyway. */
const DISPOSAL_WAIT_MS = 1_500 as const satisfies number;

/** How far in front of the camera, and how small, the content is drawn. */
const DRAW_DISTANCE = 1 as const satisfies number;
const DRAW_SCALE = 1e-4 as const satisfies number;

// The warm-up's staffs and fireballs must not borrow the scene's lights
const MUTED_LIGHTS = createPointLightRegistry();

type WarmupPhase = "settling" | "linking" | "using" | "drawing" | "done";

interface IShaderWarmupProps {
  /**
   * The shadow choice to compile for (the scene is switched to it for the
   * compile only); omitted, whatever the scene draws now.
   */
  shadows?: boolean;
  /** Called once, when the programs are compiled and linked (before the draws). */
  onCompiled?: () => void;
  /** Called once, when the warm-up is done. */
  onDone?: () => void;
}

/** Let everything in the warm-up content cast shadows, so the draws use the depth shaders. */
function castShadowsFrom(object: Object3D): void {
  if ((object as Mesh).isMesh) {
    object.castShadow = true;
  }
}

/**
 * Mounted once inside the game canvas's `<PointLightPool>`; renders nothing
 * once the warm-up is done.
 */
export default function ShaderWarmup({
  shadows,
  onCompiled,
  onDone,
}: IShaderWarmupProps): ReactElement | null {
  const gl = useThree((state) => state.gl);
  const pool = useContext(PointLightPoolContext);
  const groupRef = useRef<Group | null>(null);
  const framesRef = useRef<number>(0);
  const phaseRef = useRef<WarmupPhase>("settling");
  const pendingRef = useRef<Set<WebGLProgram>>(new Set());
  const linkStartedRef = useRef<number>(0);
  const forward = useMemo(() => new Vector3(), []);
  const [done, setDone] = useState<boolean>(false);

  // Never leave the pool held at a size if the warm-up goes away mid-draw
  useEffect(
    () => (): void => {
      if (pool) {
        pool.forced_size = null;
      }
    },
    [pool],
  );

  useFrame(({ scene, camera }): void => {
    const group = groupRef.current;
    if (!group) {
      return;
    }
    switch (phaseRef.current) {
      case "settling": {
        framesRef.current += 1;
        if (framesRef.current < SETTLE_FRAMES || !scene.fog) {
          return;
        }
        group.traverse(castShadowsFrom);
        const compileShadows: boolean = shadows ?? areSceneShadowsOn(gl);
        pendingRef.current = measurePerf("shaders.warmup", () =>
          withSceneShadows(gl, scene, compileShadows, () =>
            compileSceneForPointLightPool(gl, scene, camera),
          ),
        );
        // Kept from here on, even if a material using one is disposed first
        retainRendererShaderPrograms(gl);
        countPerfEvent("shaders.warmupPrograms", pendingRef.current.size);
        linkStartedRef.current = performance.now();
        phaseRef.current = "linking";
        return;
      }
      case "linking": {
        // With parallel compile the driver links in the background; wait
        // for it rather than blocking on the first use
        const waited: number = performance.now() - linkStartedRef.current;
        const allReady: boolean = [...pendingRef.current].every(isProgramReady);
        if (allReady || waited >= LINK_WAIT_TIMEOUT_MS) {
          phaseRef.current = "using";
        }
        return;
      }
      case "using": {
        measurePerf("shaders.warmupFirstUse", () =>
          finishProgramLinks(pendingRef.current, FIRST_USE_BUDGET_MS),
        );
        if (pendingRef.current.size === 0) {
          framesRef.current = 0;
          phaseRef.current = "drawing";
          onCompiled?.();
        }
        return;
      }
      case "drawing": {
        const frame: number = framesRef.current++;
        const size: number | undefined =
          POINT_LIGHT_POOL_SIZES[Math.floor(frame / DRAW_FRAMES_PER_POOL_SIZE)];
        if (size === undefined) {
          if (pool) {
            pool.forced_size = null;
          }
          group.visible = false;
          phaseRef.current = "done";
          // Done once the unmounted content is disposed (see below)
          setDone(true);
          return;
        }
        if (pool) {
          pool.forced_size = size;
        }
        requestSkyShadowRedraw(scene);
        camera.getWorldDirection(forward);
        camera.getWorldPosition(group.position);
        group.position.addScaledVector(forward, DRAW_DISTANCE);
        group.scale.setScalar(DRAW_SCALE);
        group.visible = true;
        return;
      }
      case "done":
        return;
    }
  });

  // The content is unmounted: done at the next idle moment, which comes once
  // the scheduler has run react-three-fiber's queued disposals of it
  useEffect(() => (done ? scheduleIdleTask(() => onDone?.(), DISPOSAL_WAIT_MS) : undefined), [done, onDone]);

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
