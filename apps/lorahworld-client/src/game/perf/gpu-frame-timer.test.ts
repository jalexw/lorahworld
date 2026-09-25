import { describe, expect, it } from "bun:test";
import { GpuFrameTimer, type ITimerQueryContext } from "./gpu-frame-timer";

const TIME_ELAPSED_EXT = 0x88bf;
const GPU_DISJOINT_EXT = 0x8fbb;

/** A fake WebGL2 context whose queries resolve when the test says so. */
function fakeContext(supported: boolean) {
  const results = new Map<object, number | null>();
  let disjoint = false;
  let active: object | null = null;
  const gl: ITimerQueryContext & { resolveAll: (ns: number) => void; setDisjoint: (d: boolean) => void } = {
    QUERY_RESULT: 1,
    QUERY_RESULT_AVAILABLE: 2,
    getExtension: () => (supported ? { TIME_ELAPSED_EXT, GPU_DISJOINT_EXT } : null),
    createQuery: () => ({}) as WebGLQuery,
    deleteQuery: () => {},
    beginQuery: (_target, query) => {
      if (active) throw new Error("query already active");
      active = query;
      results.set(query, null);
    },
    endQuery: () => {
      active = null;
    },
    getQueryParameter: (query, pname) =>
      pname === 2 ? results.get(query) !== null : results.get(query),
    getParameter: () => disjoint,
    resolveAll: (ns) => {
      for (const query of results.keys()) results.set(query, ns);
    },
    setDisjoint: (d) => {
      disjoint = d;
    },
  };
  return gl;
}

describe("GpuFrameTimer", () => {
  it("reports each frame's GPU time once its query resolves", () => {
    const gl = fakeContext(true);
    const timer = new GpuFrameTimer(gl);
    expect(timer.supported).toBeTrue();
    timer.begin(1);
    timer.end();
    const reported: [number, number][] = [];
    timer.poll((frame, ms) => reported.push([frame, ms]));
    expect(reported).toEqual([]);
    gl.resolveAll(4_500_000);
    timer.poll((frame, ms) => reported.push([frame, ms]));
    expect(reported).toEqual([[1, 4.5]]);
  });

  it("drops results the GPU flagged as disjoint", () => {
    const gl = fakeContext(true);
    const timer = new GpuFrameTimer(gl);
    timer.begin(1);
    timer.end();
    gl.resolveAll(1_000_000);
    gl.setDisjoint(true);
    const reported: number[] = [];
    timer.poll((_frame, ms) => reported.push(ms));
    expect(reported).toEqual([]);
  });

  it("never nests queries", () => {
    const gl = fakeContext(true);
    const timer = new GpuFrameTimer(gl);
    timer.begin(1);
    expect(() => timer.begin(2)).not.toThrow();
    timer.end();
  });

  it("does nothing without the extension", () => {
    const timer = new GpuFrameTimer(fakeContext(false));
    expect(timer.supported).toBeFalse();
    timer.begin(1);
    timer.end();
    timer.poll(() => {
      throw new Error("unexpected report");
    });
    timer.dispose();
  });
});
