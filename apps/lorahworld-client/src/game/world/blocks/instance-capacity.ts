// instance-capacity.ts
//
// How many instances a block type's mesh allocates. Instanced meshes are
// allocated in steps of INSTANCE_ALLOCATION_STEP instances: enough headroom
// that placing blocks rarely reallocates, small enough that a sparse type
// does not waste a huge buffer. When the block count outgrows the current
// allocation the mesh is remounted at the next step (matrices are rewritten
// before paint, so growth never flashes) — blocks are never silently
// dropped for exceeding a fixed cap. It shrinks only once the count is two
// steps below it: streaming adds a column of chunks and eviction drops one
// on every border crossing, and a type hovering about a step would
// otherwise be reallocated, and rewritten whole, on every crossing. Pure.

export const INSTANCE_ALLOCATION_STEP = 4_096 as const satisfies number;

/** Smallest allocation step count that fits the given block count. */
export function instanceCapacityFor(count: number): number {
  return (
    Math.max(1, Math.ceil(count / INSTANCE_ALLOCATION_STEP)) *
    INSTANCE_ALLOCATION_STEP
  );
}

/** The allocation for `count` instances, given the current one (0 = none yet). */
export function nextInstanceCapacity(current: number, count: number): number {
  if (count > current || count <= current - 2 * INSTANCE_ALLOCATION_STEP) {
    return instanceCapacityFor(count);
  }
  return current;
}

export default nextInstanceCapacity;
