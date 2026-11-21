/**
 * The prints a garment's cloth can be woven or printed with — polka dots,
 * gingham, stripes, little hearts, stars, flowers, strawberries. A
 * wearable names one (`WearableDefinition.pattern`) with the colours it is
 * printed in; the cloth's own colour (its dye, or its default) is the
 * ground the print sits on. The client draws each pattern as a tiling
 * pixel-art texture over the garment (its `fabric-patterns` recipes) and
 * into the item's icon, and the wiki names the print.
 *
 * Ids are persisted only through item types, never on item stacks, so a
 * pattern can be renamed in its display name freely.
 */
export const fabricPatternIds = [
  "polka_dots",
  "gingham",
  "candy_stripes",
  "hearts",
  "stars",
  "florals",
  "strawberries",
] as const satisfies readonly string[];

export type FabricPatternId = (typeof fabricPatternIds)[number];

export function isFabricPatternId(value: unknown): value is FabricPatternId {
  return typeof value === "string" && (fabricPatternIds as readonly string[]).includes(value);
}

export interface FabricPatternDefinition {
  readonly pattern_id: FabricPatternId;
  /** How the wiki names it: "Polka dots". */
  readonly display_name: string;
  readonly description: string;
}

export const FABRIC_PATTERNS: Record<FabricPatternId, FabricPatternDefinition> = {
  polka_dots: {
    pattern_id: "polka_dots",
    display_name: "Polka dots",
    description: "Round dots scattered in offset rows over the cloth.",
  },
  gingham: {
    pattern_id: "gingham",
    display_name: "Gingham",
    description: "A woven check of crossing bands, deepest where they meet.",
  },
  candy_stripes: {
    pattern_id: "candy_stripes",
    display_name: "Candy stripes",
    description: "Even stripes running up and down the cloth, like a stick of rock.",
  },
  hearts: {
    pattern_id: "hearts",
    display_name: "Hearts",
    description: "Little hearts printed in offset rows.",
  },
  stars: {
    pattern_id: "stars",
    display_name: "Stars",
    description: "Five-pointed stars and tiny twinkles, like a clear night sky.",
  },
  florals: {
    pattern_id: "florals",
    display_name: "Ditsy florals",
    description: "A scatter of tiny five-petalled flowers with bright hearts.",
  },
  strawberries: {
    pattern_id: "strawberries",
    display_name: "Strawberries",
    description: "Ripe little strawberries, seeded and leafy-topped.",
  },
};

export function getFabricPatternDefinition(pattern_id: FabricPatternId): FabricPatternDefinition {
  return FABRIC_PATTERNS[pattern_id];
}

/**
 * The print on a wearable: which pattern, and the colours it is printed in
 * over the cloth's own colour — `accent_color` for the motif (the dots, the
 * hearts, the strawberries), `detail_color` for a pattern with a second
 * colour (a flower's heart, a strawberry's leaves), or a mix of the two
 * when omitted.
 */
export interface IWearablePattern {
  readonly pattern_id: FabricPatternId;
  readonly accent_color: string;
  readonly detail_color?: string;
}
