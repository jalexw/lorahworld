// renderer-perf-context.ts
//
// Snapshot context about the renderer and the scene graph: what GPU the
// browser reports, how big the drawing buffer is, how many programs,
// geometries and textures three.js holds, and what the scene is made of.
// Read only when a snapshot or report is taken (the scene walk is O(objects)).

import type { Object3D, WebGLRenderer } from "three";

export interface IRendererPerfContext {
  gpu: string;
  webgl2: boolean;
  gpu_timer_queries: boolean;
  pixel_ratio: number;
  drawing_buffer: [number, number];
  programs: number;
  geometries: number;
  textures: number;
}

/** The GPU the browser admits to (unmasked where the debug extension allows). */
export function describeGpu(gl: WebGL2RenderingContext | WebGLRenderingContext): string {
  const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer: unknown = debugInfo
    ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)
    : gl.getParameter(gl.RENDERER);
  return typeof renderer === "string" ? renderer : "unknown";
}

export function rendererPerfContext(
  renderer: WebGLRenderer,
  gpu: string,
  gpu_timer_queries: boolean,
): IRendererPerfContext {
  const context = renderer.getContext();
  return {
    gpu,
    webgl2: typeof WebGL2RenderingContext !== "undefined" && context instanceof WebGL2RenderingContext,
    gpu_timer_queries,
    pixel_ratio: renderer.getPixelRatio(),
    drawing_buffer: [context.drawingBufferWidth, context.drawingBufferHeight],
    programs: renderer.info.programs?.length ?? 0,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
  };
}

export interface IScenePerfContext {
  objects: number;
  visible_objects: number;
  meshes: number;
  instanced_meshes: number;
  /** Instances drawn across every InstancedMesh (their `count`). */
  instances: number;
  lights: Record<string, number>;
  /** Distinct materials on meshes. */
  materials: number;
  /** R3F useFrame subscribers — each runs every frame. */
  frame_subscribers: number;
}

interface ISceneWalkNode extends Object3D {
  isMesh?: boolean;
  isInstancedMesh?: boolean;
  isLight?: boolean;
  count?: number;
  material?: unknown;
}

export function scenePerfContext(scene: Object3D, frame_subscribers: number): IScenePerfContext {
  const out: IScenePerfContext = {
    objects: 0,
    visible_objects: 0,
    meshes: 0,
    instanced_meshes: 0,
    instances: 0,
    lights: {},
    materials: 0,
    frame_subscribers,
  };
  const materials = new Set<unknown>();
  scene.traverse((object: Object3D): void => {
    const node = object as ISceneWalkNode;
    out.objects += 1;
    if (node.visible) {
      out.visible_objects += 1;
    }
    if (node.isInstancedMesh) {
      out.instanced_meshes += 1;
      out.instances += node.count ?? 0;
    } else if (node.isMesh) {
      out.meshes += 1;
    }
    if (node.isMesh) {
      const list = Array.isArray(node.material) ? node.material : [node.material];
      for (const material of list) {
        materials.add(material);
      }
    }
    if (node.isLight) {
      out.lights[node.type] = (out.lights[node.type] ?? 0) + 1;
    }
  });
  out.materials = materials.size;
  return out;
}
