import { describe, expect, it } from "bun:test";
import { buildRegionGeometry } from "./region-geometry";
import { RegionPieceCache, RegionPieceMirror, RegionPieceMissingError } from "./region-piece-sync";
import { flat, tile, triangles } from "./test-fixtures";

/** Copy entries the way postMessage would (definitions cloned, never shared). */
function cloned<T>(value: T): T {
  return structuredClone(value);
}

describe("syncing a region's pieces with the terrain worker", () => {
  it("sends each definition once, then only its handle", () => {
    const mirror = new RegionPieceMirror();
    const [a, b, c] = [tile(0, 0), tile(10, 0), flat(20, 0)];
    const first = mirror.entries("0,0", [a, b]);
    expect(first.every((entry) => entry.definition !== undefined)).toBe(true);
    const second = mirror.entries("0,0", [a, b, c]);
    expect(second.map((entry) => entry.definition !== undefined)).toEqual([false, false, true]);
    expect(second.map((entry) => entry.handle)).toEqual([...first.map((entry) => entry.handle), second[2]!.handle]);
  });

  it("gives an edited piece (a new definition object) a new handle", () => {
    const mirror = new RegionPieceMirror();
    const a = tile(0, 0);
    expect(mirror.handleOf({ ...a })).not.toBe(mirror.handleOf(a));
    expect(mirror.handleOf(a)).toBe(mirror.handleOf(a));
  });

  it("sends a forgotten region whole again", () => {
    const mirror = new RegionPieceMirror();
    const a = tile(0, 0);
    mirror.entries("0,0", [a]);
    mirror.forget("0,0");
    expect(mirror.entries("0,0", [a])[0]!.definition).toBe(a);
  });

  it("merges in the worker exactly what the main thread would", () => {
    const mirror = new RegionPieceMirror();
    const cache = new RegionPieceCache();
    const [a, b, c] = [tile(0, 0, { shore: true }), tile(10, 0), flat(20, 0)];
    cache.build("0,0", cloned(mirror.entries("0,0", [a, b])));
    // A chunk streams in, one is evicted: only the new piece travels
    const merged = cache.build("0,0", cloned(mirror.entries("0,0", [b, c])));
    const direct = buildRegionGeometry([b, c]);
    expect(triangles(merged.ground!)).toEqual(triangles(direct.ground!));
    expect(merged.water?.indices).toEqual(direct.water?.indices);
    // The evicted piece is dropped
    expect(cache.pieces).toBe(2);
  });

  it("reuses a held piece instead of rebuilding it", () => {
    const mirror = new RegionPieceMirror();
    const cache = new RegionPieceCache();
    const a = tile(0, 0);
    cache.build("0,0", mirror.entries("0,0", [a]));
    const again = mirror.entries("0,0", [a]);
    expect(again[0]!.definition).toBeUndefined();
    expect(() => cache.build("0,0", again)).not.toThrow();
  });

  it("fails loudly, and forgets the region, when a handle never arrived", () => {
    const cache = new RegionPieceCache();
    cache.build("0,0", [{ handle: 1, definition: tile(0, 0) }]);
    expect(() => cache.build("0,0", [{ handle: 2 }])).toThrow(RegionPieceMissingError);
    expect(cache.pieces).toBe(0);
  });

  it("lets go of a released region", () => {
    const cache = new RegionPieceCache();
    cache.build("0,0", [{ handle: 1, definition: tile(0, 0) }]);
    cache.build("1,0", [{ handle: 2, definition: tile(40, 0) }]);
    cache.release("0,0");
    expect(cache.pieces).toBe(1);
  });
});
