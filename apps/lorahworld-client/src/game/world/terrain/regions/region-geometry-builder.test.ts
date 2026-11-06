import { describe, expect, it } from "bun:test";
import { buildRegionGeometry, regionGeometryTransfers } from "./region-geometry";
import {
  InlineRegionGeometryBuilder,
  WorkerRegionGeometryBuilder,
  type IRegionGeometryPort,
} from "./region-geometry-builder";
import type { RegionGeometryReply, RegionGeometryRequest } from "./region-geometry-messages";
import { RegionPieceCache } from "./region-piece-sync";
import { flat, tile, triangles } from "./test-fixtures";

/**
 * A stand-in for the worker: the worker's own cache behind a message port,
 * cloning what is posted and answering on a later task, as a real one does.
 */
class FakeWorkerPort implements IRegionGeometryPort {
  public onmessage: ((event: MessageEvent<RegionGeometryReply>) => void) | null = null;
  public onerror: ((event: ErrorEvent) => void) | null = null;
  public readonly posted: RegionGeometryRequest[] = [];
  public terminated = false;
  private readonly cache = new RegionPieceCache();

  public postMessage(message: RegionGeometryRequest): void {
    const request = structuredClone(message);
    this.posted.push(request);
    if (request.type === "release") {
      this.cache.release(request.region);
      return;
    }
    let reply: RegionGeometryReply;
    try {
      const geometry = this.cache.build(request.region, request.pieces);
      // Transferred, as the worker sends it
      const moved = structuredClone(geometry, { transfer: regionGeometryTransfers(geometry) });
      reply = { type: "built", id: request.id, geometry: moved, build_ms: 1 };
    } catch (error: unknown) {
      reply = { type: "failed", id: request.id, message: String(error) };
    }
    setTimeout(() => this.onmessage?.({ data: reply } as MessageEvent<RegionGeometryReply>), 0);
  }

  public crash(): void {
    this.onerror?.({ message: "boom", preventDefault: () => {} } as ErrorEvent);
  }

  public terminate(): void {
    this.terminated = true;
  }
}

describe("building regions in the terrain worker", () => {
  it("answers with the same geometry the main thread would build", async () => {
    const port = new FakeWorkerPort();
    const builder = new WorkerRegionGeometryBuilder(port);
    const pieces = [tile(0, 0, { shore: true }), tile(10, 0), flat(20, 0)];
    const geometry = await builder.build("0,0", pieces);
    const direct = buildRegionGeometry(pieces);
    expect(builder.offThread).toBe(true);
    expect(triangles(geometry.ground!)).toEqual(triangles(direct.ground!));
    expect(geometry.water!.depths).toEqual(direct.water!.depths);
    expect(geometry.ground!.bounds).toEqual(direct.ground!.bounds);
  });

  it("sends a piece's definition only the first time its region is rebuilt", async () => {
    const port = new FakeWorkerPort();
    const builder = new WorkerRegionGeometryBuilder(port);
    const [a, b] = [tile(0, 0), tile(10, 0)];
    await builder.build("0,0", [a]);
    await builder.build("0,0", [a, b]);
    const second = port.posted[1]!;
    expect(second.type === "build" && second.pieces.map((p) => p.definition !== undefined)).toEqual([false, true]);
  });

  it("starts a released region over", async () => {
    const port = new FakeWorkerPort();
    const builder = new WorkerRegionGeometryBuilder(port);
    const a = tile(0, 0);
    await builder.build("0,0", [a]);
    builder.release("0,0");
    await builder.build("0,0", [a]);
    expect(port.posted.map((m) => m.type)).toEqual(["build", "release", "build"]);
    const rebuilt = port.posted[2]!;
    expect(rebuilt.type === "build" && rebuilt.pieces[0]!.definition !== undefined).toBe(true);
  });

  it("builds inline once the worker has failed, the waiting rebuilds included", async () => {
    const port = new FakeWorkerPort();
    const builder = new WorkerRegionGeometryBuilder(port);
    const pieces = [tile(0, 0)];
    const waiting = builder.build("0,0", pieces);
    port.crash();
    expect(builder.offThread).toBe(false);
    expect(port.terminated).toBe(true);
    const expected = triangles(buildRegionGeometry(pieces).ground!);
    expect(triangles((await waiting).ground!)).toEqual(expected);
    const posted = port.posted.length;
    expect(triangles((await builder.build("0,0", pieces)).ground!)).toEqual(expected);
    expect(port.posted.length).toBe(posted);
  });

  it("builds inline a rebuild the worker could not, and resends that region whole", async () => {
    const port = new FakeWorkerPort();
    const builder = new WorkerRegionGeometryBuilder(port);
    const a = tile(0, 0);
    await builder.build("0,0", [a]);
    // The worker loses the region behind the builder's back
    port.postMessage({ type: "release", region: "0,0" });
    const geometry = await builder.build("0,0", [a]);
    expect(triangles(geometry.ground!)).toEqual(triangles(buildRegionGeometry([a]).ground!));
    await builder.build("0,0", [a]);
    const resent = port.posted.at(-1)!;
    expect(resent.type === "build" && resent.pieces[0]!.definition !== undefined).toBe(true);
  });
});

describe("building regions inline", () => {
  it("resolves with the merged geometry", async () => {
    const pieces = [tile(0, 0)];
    const builder = new InlineRegionGeometryBuilder();
    expect(builder.offThread).toBe(false);
    expect(triangles((await builder.build("0,0", pieces)).ground!)).toEqual(
      triangles(buildRegionGeometry(pieces).ground!),
    );
  });
});
