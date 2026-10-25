// life-cell-field.ts
//
// Ground-anchored ambient life (the fireflies) is laid out on a grid of
// square cells fixed in the world, each cell worked out once — what ground
// it is, whether water is near, where its creatures hover — and the effect
// draws the cells within a radius of the camera. A cell's contents are a
// pure function of the cell, so turning the camera never changes them and
// walking only brings the ring of cells at the edge in and out.
//
// The field re-collects its cells only when the camera enters another cell
// or the caller's `version` (the terrain map) changes; a cell already
// worked out is reused, so a re-collection evaluates just the cells that
// newly came into range — the cost of what streamed in, never what is
// loaded. A cell whose ground is not loaded yet (`evaluate` returns
// undefined) is not remembered and is tried again on the next one.

/** Cells are keyed by one number (no strings built per lookup); good for |cell index| < 32768. */
const CELL_KEY_OFFSET = 32768;
const CELL_KEY_SPAN = 65536;

export function lifeCellKey(cx: number, cz: number): number {
  return (cx + CELL_KEY_OFFSET) * CELL_KEY_SPAN + (cz + CELL_KEY_OFFSET);
}

/** The cell indices of a key made by {@link lifeCellKey}. */
export function lifeCellOfKey(key: number): [number, number] {
  const cx: number = Math.floor(key / CELL_KEY_SPAN) - CELL_KEY_OFFSET;
  const cz: number = (key % CELL_KEY_SPAN) - CELL_KEY_OFFSET;
  return [cx, cz];
}

export interface ILifeCellFieldOptions<T> {
  /** Width of a cell in world units. */
  cell_size: number;
  /** Cells whose nearest point lies within this distance of the camera are collected. */
  radius: number;
  /**
   * What lives in a cell: its payload, null for nothing (remembered), or
   * undefined when it cannot be told yet (tried again next time).
   */
  evaluate: (cx: number, cz: number) => T | null | undefined;
  /** Wraps each re-collection (the frame profiler's `measurePerf`); just runs it by default. */
  measure?: <R>(label: string, fn: () => R) => R;
  label?: string;
}

export interface ILifeCellField<T> {
  /** The payloads of the cells in range of (x, z); the same array while nothing changed. */
  update: (x: number, z: number, version: unknown) => readonly T[];
  /** How many cells are remembered (for tests). */
  readonly cached: number;
  /** Forget every cell (a world swap). */
  clear: () => void;
}

export function createLifeCellField<T>({
  cell_size,
  radius,
  evaluate,
  measure = (_label, fn) => fn(),
  label = "life.cells",
}: ILifeCellFieldOptions<T>): ILifeCellField<T> {
  const cache = new Map<number, T | null>();
  const reach: number = Math.ceil(radius / cell_size);
  let last_cx: number = Number.NaN;
  let last_cz: number = Number.NaN;
  let last_version: unknown = undefined;
  let pending_unknown = false;
  let collected: readonly T[] = [];

  /** Drop remembered cells well outside the range, once the cache has grown. */
  const evict = (cx: number, cz: number): void => {
    const limit: number = (2 * reach + 1) * (2 * reach + 1) * 3;
    if (cache.size <= limit) {
      return;
    }
    const keep: number = reach + 2;
    for (const key of cache.keys()) {
      const [kx, kz] = lifeCellOfKey(key);
      if (Math.abs(kx - cx) > keep || Math.abs(kz - cz) > keep) {
        cache.delete(key);
      }
    }
  };

  const collect = (x: number, z: number, cx: number, cz: number): T[] => {
    const found: T[] = [];
    pending_unknown = false;
    for (let dx = -reach; dx <= reach; dx++) {
      for (let dz = -reach; dz <= reach; dz++) {
        const ix: number = cx + dx;
        const iz: number = cz + dz;
        // The cell's nearest point to the camera
        const nx: number = Math.max(ix * cell_size, Math.min(x, (ix + 1) * cell_size));
        const nz: number = Math.max(iz * cell_size, Math.min(z, (iz + 1) * cell_size));
        if (Math.hypot(nx - x, nz - z) > radius) {
          continue;
        }
        const key: number = lifeCellKey(ix, iz);
        let payload: T | null | undefined = cache.get(key);
        if (payload === undefined && !cache.has(key)) {
          payload = evaluate(ix, iz);
          if (payload === undefined) {
            pending_unknown = true;
            continue;
          }
          cache.set(key, payload);
        }
        if (payload) {
          found.push(payload);
        }
      }
    }
    evict(cx, cz);
    return found;
  };

  return {
    update(x, z, version) {
      const cx: number = Math.floor(x / cell_size);
      const cz: number = Math.floor(z / cell_size);
      const moved: boolean = cx !== last_cx || cz !== last_cz;
      // A new terrain version matters only while some cell is still unknown
      const retry: boolean = version !== last_version && pending_unknown;
      last_version = version;
      if (!moved && !retry) {
        return collected;
      }
      last_cx = cx;
      last_cz = cz;
      collected = measure(label, () => collect(x, z, cx, cz));
      return collected;
    },
    get cached() {
      return cache.size;
    },
    clear() {
      cache.clear();
      last_cx = last_cz = Number.NaN;
      collected = [];
    },
  };
}
