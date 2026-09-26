"use client";

import { useEffect } from "react";
import { addAfterEffect, useThree } from "@react-three/fiber";
import type { WebGLRenderer } from "three";
import { countPerfEvent } from "@/game/perf/frame-profiler-instance";
import {
  retainShaderPrograms,
  type IRetainableShaderProgram,
} from "./retain-shader-programs";

const retainedByRenderer = new WeakMap<
  WebGLRenderer,
  WeakSet<IRetainableShaderProgram>
>();

/**
 * Retain every program `gl` has compiled so far (see
 * `retain-shader-programs.ts`). Returns how many were newly retained.
 */
export function retainRendererShaderPrograms(gl: WebGLRenderer): number {
  const programs = gl.info.programs;
  if (!programs) {
    return 0;
  }
  let retained = retainedByRenderer.get(gl);
  if (!retained) {
    retained = new WeakSet();
    retainedByRenderer.set(gl, retained);
  }
  const added: number = retainShaderPrograms(programs, retained);
  if (added > 0) {
    countPerfEvent("shaders.retained", added);
  }
  return added;
}

/**
 * Keeps every shader program the game compiles alive for the session, so a
 * material variant that disappears and comes back — the next fireball, the
 * next goblin — never compiles twice. Checks right after each render,
 * before anything can dispose the materials a new program was compiled
 * for. Mounted once in the game canvas.
 */
export default function ShaderProgramRetainer(): null {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    let seen = -1;
    return addAfterEffect((): void => {
      // Retained programs are never removed, so a new one grows the list
      const count: number = gl.info.programs?.length ?? 0;
      if (count === seen) {
        return;
      }
      retainRendererShaderPrograms(gl);
      seen = count;
    });
  }, [gl]);

  return null;
}
