// region-geometry-builder.ts
//
// Where a terrain region's geometry is built. In the browser that is the
// terrain worker (`region-geometry.worker.ts`): a rebuild posts the
// region's pieces — definitions only for the ones the worker has not had,
// `region-piece-sync.ts` — and resolves with the merged arrays transferred
// back, so a chunk border crossing's heightfield building and merging
// never touches the main thread (span `worker.terrain.buildRegion`, off
// the main thread; `terrain.regionsOffThread` counts them). Without a
// worker — bun test, the sprint streaming suite, a browser that refuses
// to start one, or a worker that failed — the same pure code runs inline
// (span `terrain.mergeRegion`, as before). A rebuild never rejects: a
// worker failure falls back to building inline.

import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import {
  countPerfEvent,
  measurePerf,
  recordOffThreadPerf,
} from "@/game/perf/frame-profiler-instance";
import { buildRegionGeometry, type IRegionGeometry } from "./region-geometry";
import type { RegionGeometryReply, RegionGeometryRequest } from "./region-geometry-messages";
import { RegionPieceMirror } from "./region-piece-sync";

export interface IRegionGeometryBuilder {
  /** Whether rebuilds run in the worker. */
  readonly offThread: boolean;
  build(region: string, pieces: readonly TerrainDefinition[]): Promise<IRegionGeometry>;
  /** The region unmounted: let go of its pieces. */
  release(region: string): void;
}

export class InlineRegionGeometryBuilder implements IRegionGeometryBuilder {
  public readonly offThread = false;

  public build(_region: string, pieces: readonly TerrainDefinition[]): Promise<IRegionGeometry> {
    return Promise.resolve(measurePerf("terrain.mergeRegion", () => buildRegionGeometry(pieces)));
  }

  public release(): void {}
}

interface IPendingBuild {
  region: string;
  pieces: readonly TerrainDefinition[];
  resolve: (geometry: IRegionGeometry | PromiseLike<IRegionGeometry>) => void;
}

/** The worker's postMessage / listener surface (a `Worker`, or a fake in tests). */
export interface IRegionGeometryPort {
  postMessage(message: RegionGeometryRequest): void;
  onmessage: ((event: MessageEvent<RegionGeometryReply>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  terminate(): void;
}

export class WorkerRegionGeometryBuilder implements IRegionGeometryBuilder {
  private readonly mirror = new RegionPieceMirror();
  private readonly pending = new Map<number, IPendingBuild>();
  private readonly inline = new InlineRegionGeometryBuilder();
  private next_id = 1;
  private broken = false;

  public constructor(private readonly port: IRegionGeometryPort) {
    port.onmessage = (event): void => this.receive(event.data);
    port.onerror = (event): void => {
      event.preventDefault?.();
      this.fail(event.message || "the terrain worker failed");
    };
  }

  public get offThread(): boolean {
    return !this.broken;
  }

  public build(region: string, pieces: readonly TerrainDefinition[]): Promise<IRegionGeometry> {
    if (this.broken) {
      return this.inline.build(region, pieces);
    }
    const id: number = this.next_id++;
    return new Promise<IRegionGeometry>((resolve) => {
      this.pending.set(id, { region, pieces, resolve });
      try {
        this.port.postMessage({ type: "build", id, region, pieces: this.mirror.entries(region, pieces) });
      } catch {
        // A definition the worker cannot be sent: build this one here, send it whole next time
        this.pending.delete(id);
        this.mirror.forget(region);
        resolve(this.inline.build(region, pieces));
      }
    });
  }

  public release(region: string): void {
    this.mirror.forget(region);
    if (!this.broken) {
      this.port.postMessage({ type: "release", region });
    }
  }

  private receive(reply: RegionGeometryReply): void {
    const pending = this.pending.get(reply.id);
    if (!pending) {
      return;
    }
    this.pending.delete(reply.id);
    if (reply.type === "built") {
      recordOffThreadPerf("worker.terrain.buildRegion", reply.build_ms);
      countPerfEvent("terrain.regionsOffThread");
      pending.resolve(reply.geometry);
      return;
    }
    console.warn(`[terrain] a region rebuild failed in the worker (${reply.message}); building it here`);
    this.mirror.forget(pending.region);
    pending.resolve(this.inline.build(pending.region, pending.pieces));
  }

  /** The worker is gone: build everything inline from now on, the waiting rebuilds first. */
  private fail(reason: string): void {
    if (this.broken) {
      return;
    }
    console.warn(`[terrain] ${reason}; building terrain regions on the main thread`);
    this.broken = true;
    this.port.terminate();
    const waiting = [...this.pending.values()];
    this.pending.clear();
    for (const { region, pieces, resolve } of waiting) {
      resolve(this.inline.build(region, pieces));
    }
  }
}

function startTerrainWorker(): IRegionGeometryBuilder {
  if (typeof window === "undefined" || typeof Worker === "undefined") {
    return new InlineRegionGeometryBuilder();
  }
  try {
    // Written out in full so the bundler sees the worker entry and builds it
    const worker = new Worker(new URL("./region-geometry.worker.ts", import.meta.url), {
      type: "module",
      name: "terrain-regions",
    });
    return new WorkerRegionGeometryBuilder(worker as unknown as IRegionGeometryPort);
  } catch (error: unknown) {
    console.warn("[terrain] could not start the terrain worker; building regions inline", error);
    return new InlineRegionGeometryBuilder();
  }
}

let builder: IRegionGeometryBuilder | null = null;

/** The page's region geometry builder (the worker, started on first use, or inline). */
export function terrainRegionGeometry(): IRegionGeometryBuilder {
  if (!builder) {
    builder = startTerrainWorker();
  }
  return builder;
}
