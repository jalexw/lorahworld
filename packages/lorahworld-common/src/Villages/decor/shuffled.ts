import type { TSeededRandom } from "@/Terrain/ChunkTerrainGenerator/seeded-random";

/** The items in a rolled order (a copy). */
export function shuffled<T>(items: readonly T[], random: TSeededRandom): T[] {
  const order = [...items];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order;
}
