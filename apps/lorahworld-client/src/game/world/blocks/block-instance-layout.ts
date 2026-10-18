// block-instance-layout.ts
//
// Where each chunk's segment of a group sits in its mesh's instance buffer,
// and what changing from one set of segments to the next takes. Segments
// that stay keep their order and slide down over the gaps the removed ones
// leave (a copy within the buffer); new segments are written after them. So
// a chunk streamed in writes its own instances and a chunk evicted moves
// the instances after it, instead of every instance of the type being
// recomputed and re-uploaded. Pure.

import type { WorldBlockDefinition } from "@lorahworld/common/Blocks";

type TSegment = readonly WorldBlockDefinition[];

/** The segments a mesh's buffer holds, in buffer order, and where each starts. */
export interface IBlockInstanceLayout {
  segments: readonly TSegment[];
  offsets: readonly number[];
  count: number;
}

/** Copy `count` instances from index `from` down to `to` (`to` < `from`). */
export interface IInstanceMove {
  from: number;
  to: number;
  count: number;
}

export interface IBlockInstanceLayoutPlan {
  layout: IBlockInstanceLayout;
  /** In order: each moves down, into instances already moved or freed. */
  moves: IInstanceMove[];
  /** Segments to write from scratch, at their offsets. */
  writes: { segment: TSegment; offset: number }[];
  /** The first instance that differs from the previous buffer (the count when none). */
  dirty_from: number;
  /** Whether any segment left (the buffer shrank or shifted). */
  removed: boolean;
}

/**
 * The plan from `previous` (null: an empty or freshly allocated buffer) to
 * a buffer holding `segments` (in any order: the layout keeps its own).
 */
export function planBlockInstanceLayout(
  previous: IBlockInstanceLayout | null,
  segments: readonly TSegment[],
): IBlockInstanceLayoutPlan {
  const wanted = new Set<TSegment>(segments);
  const kept = new Set<TSegment>();
  const next: TSegment[] = [];
  const offsets: number[] = [];
  const moves: IInstanceMove[] = [];
  let count = 0;
  let dirty_from = Number.POSITIVE_INFINITY;
  let removed = false;
  previous?.segments.forEach((segment, i) => {
    if (!wanted.has(segment)) {
      removed = true;
      return;
    }
    const from: number = previous.offsets[i]!;
    if (from !== count && segment.length > 0) {
      moves.push({ from, to: count, count: segment.length });
      dirty_from = Math.min(dirty_from, count);
    }
    kept.add(segment);
    next.push(segment);
    offsets.push(count);
    count += segment.length;
  });
  const writes: { segment: TSegment; offset: number }[] = [];
  for (const segment of segments) {
    if (kept.has(segment)) {
      continue;
    }
    kept.add(segment);
    writes.push({ segment, offset: count });
    if (segment.length > 0) {
      dirty_from = Math.min(dirty_from, count);
    }
    next.push(segment);
    offsets.push(count);
    count += segment.length;
  }
  return {
    layout: { segments: next, offsets, count },
    moves,
    writes,
    dirty_from: Math.min(dirty_from, count),
    removed,
  };
}
