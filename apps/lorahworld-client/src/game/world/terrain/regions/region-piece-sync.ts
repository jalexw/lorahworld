// region-piece-sync.ts
//
// How the terrain worker knows a region's pieces without being sent them
// again on every rebuild. The main thread gives each definition object a
// numeric handle (definitions are immutable in the terrain store: an edited
// piece is a new object, so a new handle) and remembers, per region, which
// handles it has sent (`RegionPieceMirror`); a rebuild names the region's
// handles in order and carries a definition only for the ones the worker
// has not had for that region. The worker keeps each region's built pieces
// by handle (`RegionPieceCache`) and drops the ones a rebuild no longer
// names. Messages to a worker arrive in the order they were posted, so the
// mirror, updated as each rebuild is posted, always matches what the cache
// will hold once it has read that rebuild. A piece belongs to one region
// (by its origin), so the regions never share handles. Pure.

import type { TerrainDefinition } from "@lorahworld/common/Terrain";
import {
  buildRegionPieceGeometry,
  mergeRegionGeometry,
  type IRegionGeometry,
  type IRegionPieceGeometry,
} from "./region-geometry";

/** A region's piece as a rebuild names it: its handle, and its definition if the worker lacks it. */
export interface IRegionPieceEntry {
  handle: number;
  definition?: TerrainDefinition;
}

/** A rebuild named a handle the worker never had for that region (the two sides fell out of step). */
export class RegionPieceMissingError extends Error {
  public constructor(region: string, handle: number) {
    super(`Terrain region ${region} has no piece ${handle}`);
    this.name = "RegionPieceMissingError";
  }
}

/** The main thread's side: handles for definitions, and what each region has been sent. */
export class RegionPieceMirror {
  private next_handle = 1;
  private readonly handles = new WeakMap<TerrainDefinition, number>();
  private readonly sent = new Map<string, Set<number>>();

  public handleOf(definition: TerrainDefinition): number {
    let handle = this.handles.get(definition);
    if (handle === undefined) {
      handle = this.next_handle++;
      this.handles.set(definition, handle);
    }
    return handle;
  }

  /** The entries a rebuild of `region` posts (and, from now on, what the worker holds for it). */
  public entries(region: string, pieces: readonly TerrainDefinition[]): IRegionPieceEntry[] {
    const had: Set<number> | undefined = this.sent.get(region);
    const now = new Set<number>();
    const entries: IRegionPieceEntry[] = pieces.map((definition): IRegionPieceEntry => {
      const handle: number = this.handleOf(definition);
      const known: boolean = (had?.has(handle) ?? false) || now.has(handle);
      now.add(handle);
      return known ? { handle } : { handle, definition };
    });
    this.sent.set(region, now);
    return entries;
  }

  /** The worker no longer holds `region` (released, or its rebuild failed): send it whole next time. */
  public forget(region: string): void {
    this.sent.delete(region);
  }

  /** How many regions have pieces with the worker. */
  public get regions(): number {
    return this.sent.size;
  }
}

/** The worker's side: each region's built pieces, by handle. */
export class RegionPieceCache {
  private readonly regions = new Map<string, Map<number, IRegionPieceGeometry>>();

  /** Merge `region` from its entries, building only the pieces it has not had. */
  public build(region: string, entries: readonly IRegionPieceEntry[]): IRegionGeometry {
    const previous = this.regions.get(region);
    const next = new Map<number, IRegionPieceGeometry>();
    const pieces: IRegionPieceGeometry[] = [];
    for (const { handle, definition } of entries) {
      let piece: IRegionPieceGeometry | undefined = next.get(handle) ?? previous?.get(handle);
      if (!piece && definition) {
        piece = buildRegionPieceGeometry(definition);
      }
      if (!piece) {
        this.regions.delete(region);
        throw new RegionPieceMissingError(region, handle);
      }
      next.set(handle, piece);
      pieces.push(piece);
    }
    this.regions.set(region, next);
    return mergeRegionGeometry(pieces);
  }

  public release(region: string): void {
    this.regions.delete(region);
  }

  /** Pieces held across every region. */
  public get pieces(): number {
    let count = 0;
    for (const region of this.regions.values()) {
      count += region.size;
    }
    return count;
  }
}
