// flower-field.ts
//
// The Flower Field spell's effect: pick which of the open grass cells round
// the caster bloom (up to the spell's count) and with which flowers — a few
// kinds per field, each cell taking the kind of its nearest clump heart, so
// the field grows in drifts rather than a jumble — then plant them on the
// block grid exactly as a placed flower would be, logged for the broadcast
// and for persistence.

import { createWorldBlock, type BlockCellPosition } from "@/Blocks/Block";
import { getWorldBlock, setWorldBlock } from "@/Blocks/WorldBlockData";
import type { FlowerBlockType } from "@/Blocks/flower-block-types";
import type { SpellFlowerFieldConfig } from "@/Combat/Spell";
import type { ICombatSimulationOpts } from "./combat-simulation-opts";

export interface IFlowerFieldPlanting {
  block_type: FlowerBlockType;
  cell: BlockCellPosition;
}

/** A shuffled copy (Fisher–Yates) drawn from `random`. */
function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

/**
 * Which cells bloom and with what: up to `max_flowers` of the candidate
 * cells at random, `clumps` different flowers (fewer if the spell lists
 * fewer), and every chosen cell the flower of the clump heart nearest it
 * (the hearts being the first chosen cells). Pure given `random`.
 */
export function planFlowerField(
  cells: readonly BlockCellPosition[],
  effect: SpellFlowerFieldConfig,
  random: () => number,
): IFlowerFieldPlanting[] {
  const count = Math.min(cells.length, Math.max(0, Math.floor(effect.max_flowers)));
  if (count === 0 || effect.flowers.length === 0) {
    return [];
  }
  const chosen = shuffled(cells, random).slice(0, count);
  const kinds = shuffled(effect.flowers, random).slice(
    0,
    Math.max(1, Math.min(Math.floor(effect.clumps), effect.flowers.length)),
  );
  const hearts = kinds.map((_, index) => chosen[index % chosen.length]!);
  return chosen.map((cell): IFlowerFieldPlanting => {
    let nearest = 0;
    let nearest_distance = Number.POSITIVE_INFINITY;
    hearts.forEach((heart, index): void => {
      const distance = (heart[0] - cell[0]) ** 2 + (heart[2] - cell[2]) ** 2;
      if (distance < nearest_distance) {
        nearest_distance = distance;
        nearest = index;
      }
    });
    return { block_type: kinds[nearest]!, cell };
  });
}

/**
 * Grow the field: plant each planned flower in its (still empty) cell and
 * log it as the caster's placement, so clients see it bloom and the world's
 * persistence queue saves it like any placed flower. Without a block edit
 * log (combat-only tests) nothing is planted. Returns how many bloomed.
 */
export function growFlowerField(
  opts: ICombatSimulationOpts,
  uid: string,
  effect: SpellFlowerFieldConfig,
  cells: readonly BlockCellPosition[],
): number {
  const { state, config, logBlockEdit } = opts;
  if (!logBlockEdit) {
    return 0;
  }
  let planted = 0;
  for (const { block_type, cell } of planFlowerField(cells, effect, opts.random ?? Math.random)) {
    if (getWorldBlock(state.blocks, cell)) {
      continue;
    }
    const block = createWorldBlock(block_type, cell);
    setWorldBlock(state.blocks, block, config.chunk_size);
    logBlockEdit({ kind: "blockPlaced", block, by_uid: uid });
    planted++;
  }
  return planted;
}
