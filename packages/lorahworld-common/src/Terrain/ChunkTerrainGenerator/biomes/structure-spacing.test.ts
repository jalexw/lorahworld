import { describe, expect, test } from "bun:test";
import { hashStringToSeed } from "../noise";
import { STRUCTURE_MIN_CHUNK_DISTANCE } from "./constants";
import {
  chunkStructurePriority,
  outranksNearbyStructureCandidates,
} from "./structure-spacing";

const SEED = hashStringToSeed("example");

/** Every chunk is a candidate: the harshest test of the spacing rule. */
const ALL_CANDIDATES = (): boolean => true;

describe("chunkStructurePriority", () => {
  test("is deterministic, in [0, 1), and differs between chunks and seeds", () => {
    expect(chunkStructurePriority(SEED, 3, -4)).toBe(
      chunkStructurePriority(SEED, 3, -4),
    );
    for (const [x, y] of [[0, 0], [3, -4], [-120, 77]] as const) {
      const priority: number = chunkStructurePriority(SEED, x, y);
      expect(priority).toBeGreaterThanOrEqual(0);
      expect(priority).toBeLessThan(1);
    }
    expect(chunkStructurePriority(SEED, 3, -4)).not.toBe(
      chunkStructurePriority(SEED, 4, -4),
    );
    expect(chunkStructurePriority(SEED, 3, -4)).not.toBe(
      chunkStructurePriority(hashStringToSeed("other"), 3, -4),
    );
  });
});

describe("outranksNearbyStructureCandidates", () => {
  test("a lone candidate always wins", () => {
    const isCandidate = (x: number, y: number): boolean => x === 5 && y === 5;
    expect(outranksNearbyStructureCandidates(SEED, 5, 5, isCandidate)).toBeTrue();
  });

  test("never lets two winners stand within the minimum spacing", () => {
    const reach: number = STRUCTURE_MIN_CHUNK_DISTANCE - 1;
    const winners: [number, number][] = [];
    for (let x = -30; x <= 30; x++) {
      for (let y = -30; y <= 30; y++) {
        if (outranksNearbyStructureCandidates(SEED, x, y, ALL_CANDIDATES)) {
          winners.push([x, y]);
        }
      }
    }
    // With every chunk a candidate the spacing is the only thing thinning
    // them out, so the winners are a lattice, not an empty set
    expect(winners.length).toBeGreaterThan(0);
    for (const [ax, ay] of winners) {
      for (const [bx, by] of winners) {
        if (ax === bx && ay === by) continue;
        const separation: number = Math.max(Math.abs(ax - bx), Math.abs(ay - by));
        expect(separation).toBeGreaterThan(reach);
      }
    }
  });

  test("of two neighbouring candidates exactly one wins, whichever is asked first", () => {
    let pairs = 0;
    for (let x = 0; x < 40; x++) {
      for (let y = 0; y < 40; y++) {
        const isPair = (cx: number, cy: number): boolean =>
          (cx === x && cy === y) || (cx === x + 1 && cy === y);
        const a = outranksNearbyStructureCandidates(SEED, x, y, isPair);
        const b = outranksNearbyStructureCandidates(SEED, x + 1, y, isPair);
        expect(a).not.toBe(b);
        pairs++;
      }
    }
    expect(pairs).toBe(1600);
  });

  test("a candidate just outside the spacing square is ignored", () => {
    const far: number = STRUCTURE_MIN_CHUNK_DISTANCE;
    const isCandidate = (x: number, y: number): boolean =>
      (x === 0 && y === 0) || (x === far && y === 0);
    expect(outranksNearbyStructureCandidates(SEED, 0, 0, isCandidate)).toBeTrue();
    expect(outranksNearbyStructureCandidates(SEED, far, 0, isCandidate)).toBeTrue();
  });
});
