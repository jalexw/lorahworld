"use client";

// FrameProfilerProbe.tsx
//
// Wires the frame profiler into the R3F render loop. Mounted once inside
// the game's <Canvas>:
//   - R3F's global before-effect marks each frame's start (its rAF
//     timestamp) and its after-effect closes the frame's own work;
//   - the renderer's `render` is wrapped to time the draw on the CPU, count
//     draw calls and shader programs compiled mid-frame, and (while the
//     overlay is open) open a GPU timer query at the frame's first render,
//     closed when the frame's work is — so a frame drawn in several
//     renders (the scene, then the bloom's passes) is timed as one;
//   - the browser's long-animation-frame entries are attached to the
//     dropped frames they overlap;
//   - renderer, scene and world context providers are registered for
//     snapshots and reports.

import { useEffect, useRef } from "react";
import { addAfterEffect, addEffect, useThree } from "@react-three/fiber";
import type { Camera, Object3D } from "three";
import usePerfOverlayStore from "@/stores/usePerfOverlayStore";
import { getFrameProfiler, registerPerfContext } from "./frame-profiler-instance";
import { GpuFrameTimer } from "./gpu-frame-timer";
import { observeLongTasks } from "./long-task-observer";
import { describeGpu, rendererPerfContext, scenePerfContext } from "./renderer-perf-context";
import { worldPerfContext } from "./world-perf-context";

export default function FrameProfilerProbe(): null {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const get = useThree((state) => state.get);
  const gpuTimingEnabled: boolean = usePerfOverlayStore((state) => state.open);
  const gpuTimerRef = useRef<GpuFrameTimer | null>(null);

  // GPU timer queries only while the overlay is open: they are cheap, but
  // nobody reads them otherwise.
  useEffect(() => {
    if (!gpuTimingEnabled) {
      return;
    }
    const timer = new GpuFrameTimer(gl.getContext() as WebGL2RenderingContext);
    if (!timer.supported) {
      return;
    }
    gpuTimerRef.current = timer;
    return (): void => {
      gpuTimerRef.current = null;
      timer.dispose();
    };
  }, [gl, gpuTimingEnabled]);

  useEffect(() => {
    const profiler = getFrameProfiler();
    let workStart = 0;
    let renderMs = 0;
    let drawCalls = 0;
    let triangles = 0;
    let programsCompiled = 0;
    let inFrame = false;

    const originalRender = gl.render;
    gl.render = function profiledRender(renderScene: Object3D, camera: Camera): void {
      const programsBefore: number = gl.info.programs?.length ?? 0;
      const timer = gpuTimerRef.current;
      timer?.begin(profiler.currentFrame);
      const t0: number = performance.now();
      try {
        originalRender.call(gl, renderScene, camera);
      } finally {
        renderMs += performance.now() - t0;
        programsCompiled += Math.max(0, (gl.info.programs?.length ?? 0) - programsBefore);
        drawCalls += gl.info.render.calls;
        triangles += gl.info.render.triangles;
      }
    };

    const closeFrameWork = (): void => {
      inFrame = false;
      // One query for the whole frame: it opens at the frame's first render
      // (the scene's) and closes here, so the passes drawn after it — the
      // bloom's — are timed with it rather than each replacing its result
      gpuTimerRef.current?.end();
      const total: number = performance.now() - workStart;
      profiler.exitFrameWork({
        frame_callbacks_ms: Math.max(0, total - renderMs),
        render_ms: renderMs,
        draw_calls: drawCalls,
        triangles,
        programs_compiled: programsCompiled,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
      });
      // Each compile stalls the frame (tens to hundreds of ms): a light
      // mounting or unmounting changes every lit material's program, and
      // the first frame at a new light count compiles them all.
      if (programsCompiled > 0) {
        profiler.countEvent("render.programsCompiled", programsCompiled);
      }
    };

    const removeEffect = addEffect((timestamp: number): void => {
      // A frame callback that threw skips the after-effect; close it here so
      // the nesting depth cannot drift.
      if (inFrame) {
        closeFrameWork();
      }
      profiler.beginFrame(timestamp);
      gpuTimerRef.current?.poll((frame, gpuMs) => profiler.recordGpuTime(frame, gpuMs));
      renderMs = 0;
      drawCalls = 0;
      triangles = 0;
      programsCompiled = 0;
      inFrame = true;
      profiler.enterFrameWork();
      workStart = performance.now();
    });
    const removeAfterEffect = addAfterEffect((): void => {
      if (inFrame) {
        closeFrameWork();
      }
    });

    // rAF stops while the tab is hidden; the gap back is not a hitch.
    const onVisibilityChange = (): void => {
      if (document.visibilityState === "hidden") {
        profiler.pause();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    const stopObservingLongTasks = observeLongTasks((task) => profiler.attachLongTask(task));

    const gpu: string = describeGpu(gl.getContext());
    const gpuTimerQueries: boolean = new GpuFrameTimer(
      gl.getContext() as WebGL2RenderingContext,
    ).supported;
    const unregisterRenderer = registerPerfContext("renderer", () =>
      rendererPerfContext(gl, gpu, gpuTimerQueries),
    );
    const unregisterScene = registerPerfContext("scene", () =>
      scenePerfContext(scene, get().internal.subscribers.length),
    );
    const unregisterWorld = registerPerfContext("world", worldPerfContext);

    return (): void => {
      gl.render = originalRender;
      removeEffect();
      removeAfterEffect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      stopObservingLongTasks();
      unregisterRenderer();
      unregisterScene();
      unregisterWorld();
    };
  }, [gl, scene, get]);

  return null;
}
