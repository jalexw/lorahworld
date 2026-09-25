// gpu-frame-timer.ts
//
// GPU time per rendered frame through WebGL2 timer queries
// (EXT_disjoint_timer_query_webgl2 — Chromium desktop; Firefox and Safari
// do not expose it). Tells a GPU-bound frame (fill rate, overdraw, too many
// lights) apart from a CPU-bound one. Results resolve a few frames late, so
// finished queries are polled once per frame and reported by frame number.

/** The subset of the extension object this timer uses. */
interface ITimerQueryExtension {
  readonly TIME_ELAPSED_EXT: GLenum;
  readonly GPU_DISJOINT_EXT: GLenum;
}

/** The subset of WebGL2RenderingContext this timer uses (fakeable in tests). */
export interface ITimerQueryContext {
  getExtension(name: "EXT_disjoint_timer_query_webgl2"): unknown;
  createQuery(): WebGLQuery | null;
  deleteQuery(query: WebGLQuery | null): void;
  beginQuery(target: GLenum, query: WebGLQuery): void;
  endQuery(target: GLenum): void;
  getQueryParameter(query: WebGLQuery, pname: GLenum): unknown;
  getParameter(pname: GLenum): unknown;
  readonly QUERY_RESULT: GLenum;
  readonly QUERY_RESULT_AVAILABLE: GLenum;
}

/** Queries in flight before new frames stop being timed (a stuck driver never grows this). */
const MAX_PENDING_QUERIES = 8 as const satisfies number;

export class GpuFrameTimer {
  private readonly ext: ITimerQueryExtension | null;
  private readonly pending: { query: WebGLQuery; frame: number }[] = [];
  private readonly pool: WebGLQuery[] = [];
  private active: { query: WebGLQuery; frame: number } | null = null;

  public constructor(private readonly gl: ITimerQueryContext) {
    this.ext =
      (gl.getExtension("EXT_disjoint_timer_query_webgl2") as ITimerQueryExtension | null) ?? null;
  }

  public get supported(): boolean {
    return this.ext !== null;
  }

  /** Start timing `frame`'s GPU work. No-op while another query is open or too many are pending. */
  public begin(frame: number): void {
    if (!this.ext || this.active || this.pending.length >= MAX_PENDING_QUERIES) {
      return;
    }
    const query = this.pool.pop() ?? this.gl.createQuery();
    if (!query) {
      return;
    }
    this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, query);
    this.active = { query, frame };
  }

  public end(): void {
    if (!this.ext || !this.active) {
      return;
    }
    this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
    this.pending.push(this.active);
    this.active = null;
  }

  /** Report every query that has resolved, oldest first. Disjoint (invalid) results are dropped. */
  public poll(report: (frame: number, gpu_ms: number) => void): void {
    if (!this.ext || this.pending.length === 0) {
      return;
    }
    const disjoint = Boolean(this.gl.getParameter(this.ext.GPU_DISJOINT_EXT));
    while (this.pending.length > 0) {
      const { query, frame } = this.pending[0]!;
      if (!this.gl.getQueryParameter(query, this.gl.QUERY_RESULT_AVAILABLE)) {
        break;
      }
      this.pending.shift();
      const ns = Number(this.gl.getQueryParameter(query, this.gl.QUERY_RESULT));
      if (!disjoint && Number.isFinite(ns)) {
        report(frame, ns / 1e6);
      }
      this.pool.push(query);
    }
  }

  public dispose(): void {
    if (this.active && this.ext) {
      this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
      this.pool.push(this.active.query);
      this.active = null;
    }
    for (const { query } of this.pending.splice(0)) {
      this.gl.deleteQuery(query);
    }
    for (const query of this.pool.splice(0)) {
      this.gl.deleteQuery(query);
    }
  }
}
