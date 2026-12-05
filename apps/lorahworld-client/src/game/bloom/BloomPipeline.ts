// BloomPipeline.ts
//
// The bloom's GPU side. After the scene has been drawn to the canvas as
// always, `render` copies the finished frame into a texture, keeps its
// bright parts at half size, blurs them down a chain of ever smaller
// targets and back up (`bloom-chain.ts`, `bloom-shaders.ts`), and adds the
// result onto the canvas. The scene's own render is untouched — same
// framebuffer, same antialiasing, same shaders — so turning bloom on
// recompiles nothing and changes no colour but the glow it adds.
//
// Everything is 8-bit and at most half the frame's size; the copy is the
// only full-size step. Nothing is allocated per frame.

import {
  BufferGeometry,
  ClampToEdgeWrapping,
  Float32BufferAttribute,
  FramebufferTexture,
  LinearFilter,
  Mesh,
  NoColorSpace,
  OrthographicCamera,
  RGBAFormat,
  RGBFormat,
  Scene,
  UnsignedByteType,
  Vector2,
  WebGLRenderTarget,
  type ShaderMaterial,
  type Texture,
  type WebGLRenderer,
} from "three";
import { BLOOM_UPSAMPLE_BLEND, bloomLevelSizes, type IBloomLevelSize } from "./bloom-chain";
import type { IBloomLook } from "./bloom-look";
import {
  createBloomCompositeMaterial,
  createBloomDownsampleMaterial,
  createBloomPrefilterMaterial,
  createBloomUpsampleMaterial,
  type BloomPassMaterial,
} from "./bloom-shaders";

/** One triangle that covers the whole target (its corners hang off it). */
function createFullscreenTriangle(): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  geometry.setAttribute("uv", new Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  return geometry;
}

function createLevelTarget({ width, height }: IBloomLevelSize): WebGLRenderTarget {
  return new WebGLRenderTarget(width, height, {
    format: RGBAFormat,
    type: UnsignedByteType,
    colorSpace: NoColorSpace,
    minFilter: LinearFilter,
    magFilter: LinearFilter,
    wrapS: ClampToEdgeWrapping,
    wrapT: ClampToEdgeWrapping,
    generateMipmaps: false,
    depthBuffer: false,
    stencilBuffer: false,
  });
}

export class BloomPipeline {
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly geometry = createFullscreenTriangle();
  private readonly prefilter = createBloomPrefilterMaterial();
  private readonly downsample = createBloomDownsampleMaterial();
  private readonly upsample = createBloomUpsampleMaterial();
  private readonly composite = createBloomCompositeMaterial();
  private readonly quad: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly bufferSize = new Vector2();
  private frame: FramebufferTexture | null = null;
  private levels: WebGLRenderTarget[] = [];
  private width: number = 0;
  private height: number = 0;

  public constructor() {
    this.quad = new Mesh<BufferGeometry, ShaderMaterial>(this.geometry, this.prefilter);
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }

  /** How many blur levels the chain has at the current size. */
  public get levelCount(): number {
    return this.levels.length;
  }

  /** Make the frame copy and the chain fit a drawing buffer `width` × `height` pixels. */
  public setSize(width: number, height: number): void {
    if (width === this.width && height === this.height) {
      return;
    }
    this.width = width;
    this.height = height;
    this.frame?.dispose();
    // RGB: an opaque canvas has no alpha to copy (copying it into RGBA is an error)
    const frame = new FramebufferTexture(width, height);
    frame.format = RGBFormat;
    frame.minFilter = LinearFilter;
    frame.magFilter = LinearFilter;
    this.frame = frame;
    const sizes: IBloomLevelSize[] = bloomLevelSizes(width, height);
    sizes.forEach((size, index) => {
      const level = this.levels[index];
      if (level) {
        level.setSize(size.width, size.height);
      } else {
        this.levels.push(createLevelTarget(size));
      }
    });
    for (const spare of this.levels.splice(sizes.length)) {
      spare.dispose();
    }
  }

  private draw(
    renderer: WebGLRenderer,
    material: BloomPassMaterial,
    source: Texture,
    source_width: number,
    source_height: number,
    target: WebGLRenderTarget | null,
  ): void {
    material.uniforms.tSource.value = source;
    material.uniforms.uTexel.value.set(1 / source_width, 1 / source_height);
    this.quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(this.scene, this.camera);
  }

  /**
   * Add the bloom to the frame the renderer has just drawn to the canvas
   * (the canvas must be the current render target).
   */
  public render(renderer: WebGLRenderer, look: Readonly<IBloomLook>): void {
    const size = renderer.getDrawingBufferSize(this.bufferSize);
    this.setSize(Math.floor(size.x), Math.floor(size.y));
    const frame = this.frame;
    const levels = this.levels;
    const first = levels[0];
    if (!frame || !first || this.width < 2 || this.height < 2) {
      return;
    }
    const autoClear: boolean = renderer.autoClear;
    // Every pass covers its whole target, and the last must not clear the frame
    renderer.autoClear = false;
    try {
      renderer.copyFramebufferToTexture(frame);
      this.prefilter.uniforms.uThreshold.value = look.threshold;
      this.prefilter.uniforms.uKnee.value = look.knee;
      this.draw(renderer, this.prefilter, frame, this.width, this.height, first);
      for (let i = 1; i < levels.length; i++) {
        const above = levels[i - 1]!;
        this.draw(renderer, this.downsample, above.texture, above.width, above.height, levels[i]!);
      }
      this.upsample.uniforms.uAmount.value = BLOOM_UPSAMPLE_BLEND;
      for (let i = levels.length - 2; i >= 0; i--) {
        const beneath = levels[i + 1]!;
        this.draw(renderer, this.upsample, beneath.texture, beneath.width, beneath.height, levels[i]!);
      }
      this.composite.uniforms.uAmount.value = look.strength;
      this.draw(renderer, this.composite, first.texture, first.width, first.height, null);
    } finally {
      renderer.setRenderTarget(null);
      renderer.autoClear = autoClear;
    }
  }

  public dispose(): void {
    this.frame?.dispose();
    this.frame = null;
    for (const level of this.levels) {
      level.dispose();
    }
    this.levels = [];
    this.width = this.height = 0;
    this.geometry.dispose();
    this.prefilter.dispose();
    this.downsample.dispose();
    this.upsample.dispose();
    this.composite.dispose();
  }
}
