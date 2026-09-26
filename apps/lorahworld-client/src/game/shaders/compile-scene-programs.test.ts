import { describe, expect, it } from "bun:test";
import {
  Group,
  PerspectiveCamera,
  PointLight,
  Scene,
  type Material,
  type WebGLProgram,
  type WebGLRenderer,
} from "three";
import { POINT_LIGHT_POOL_LIGHT_TAG } from "@/game/world/lights/point-light-registry";
import {
  compileSceneForPointLightPool,
  findPointLightPoolLights,
  finishProgramLinks,
  isProgramReady,
} from "./compile-scene-programs";

function poolLight(index: number, visible: boolean = false): PointLight {
  const light = new PointLight();
  light.visible = visible;
  light.userData[POINT_LIGHT_POOL_LIGHT_TAG] = index;
  return light;
}

interface IFakeProgram {
  uses: number;
  getUniforms: () => void;
  getAttributes: () => void;
  isReady?: () => boolean;
}

function fakeProgram(): IFakeProgram {
  const program: IFakeProgram = {
    uses: 0,
    getUniforms: () => {
      program.uses += 1;
    },
    getAttributes: () => {},
  };
  return program;
}

describe("compiling the scene for the point light pool", () => {
  it("finds the pool's lights, in pool order, and nothing else", () => {
    const scene = new Scene();
    const nested = new Group();
    const second = poolLight(1, true);
    const first = poolLight(0);
    nested.add(first);
    scene.add(second, nested, new PointLight());
    expect(findPointLightPoolLights(scene)).toEqual([first, second]);
  });

  it("compiles at every pool size and puts the lights back", () => {
    const scene = new Scene();
    const lights = [poolLight(0, true), poolLight(1), poolLight(2)];
    scene.add(...lights);
    const seen: boolean[][] = [];
    const programs = [fakeProgram(), fakeProgram(), fakeProgram()];
    const material = {} as Material;
    let call = 0;
    const gl = {
      compile: (): Set<Material> => {
        seen.push(lights.map((light) => light.visible));
        call += 1;
        return new Set([material]);
      },
      properties: {
        get: () => ({ currentProgram: programs[call - 1] }),
      },
    } as unknown as WebGLRenderer;

    const compiled = compileSceneForPointLightPool(
      gl,
      scene,
      new PerspectiveCamera(),
      [0, 1, 3],
    );

    expect(seen).toEqual([
      [false, false, false],
      [true, false, false],
      [true, true, true],
    ]);
    expect([...compiled]).toEqual(programs as unknown as WebGLProgram[]);
    expect(lights.map((light) => light.visible)).toEqual([true, false, false]);
  });
});

describe("finishing program links", () => {
  it("uses programs until the frame budget is spent, at least one", () => {
    const programs = [fakeProgram(), fakeProgram(), fakeProgram()];
    const pending = new Set(programs as unknown as WebGLProgram[]);
    let clock = 0;
    const now = (): number => {
      clock += 5;
      return clock;
    };

    // 5 ms per program against an 8 ms budget: two this frame
    expect(finishProgramLinks(pending, 8, now)).toBe(2);
    expect(pending.size).toBe(1);
    expect(finishProgramLinks(pending, 0, now)).toBe(1);
    expect(pending.size).toBe(0);
    expect(programs.map((program) => program.uses)).toEqual([1, 1, 1]);
  });

  it("treats a program as ready unless the driver says otherwise", () => {
    const unknown = fakeProgram();
    const linking = { ...fakeProgram(), isReady: () => false };
    const linked = { ...fakeProgram(), isReady: () => true };
    expect(isProgramReady(unknown as unknown as WebGLProgram)).toBe(true);
    expect(isProgramReady(linking as unknown as WebGLProgram)).toBe(false);
    expect(isProgramReady(linked as unknown as WebGLProgram)).toBe(true);
  });
});
