// bounded-memo.ts
//
// A small least-recently-used cache for pure per-chunk results the smooth
// generator reads many times over while one neighbourhood is generated
// (each chunk's ground extent, each tile), bounded so a long-lived world
// does not keep every chunk it ever touched.

export interface IBoundedMemo<V> {
  get(key: string, compute: () => V): V;
}

export function createBoundedMemo<V>(capacity: number): IBoundedMemo<V> {
  const entries = new Map<string, V>();
  return {
    get(key: string, compute: () => V): V {
      if (entries.has(key)) {
        const value = entries.get(key)!;
        // Refresh: Map iteration order is insertion order
        entries.delete(key);
        entries.set(key, value);
        return value;
      }
      const value = compute();
      entries.set(key, value);
      if (entries.size > capacity) {
        entries.delete(entries.keys().next().value!);
      }
      return value;
    },
  };
}
