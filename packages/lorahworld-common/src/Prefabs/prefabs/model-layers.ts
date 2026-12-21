// model-layers.ts
//
// Pictures too regular to draw by hand in a voxel model (see
// `../voxel-model.ts`): layers of the same size that hold only a few
// characters — a post, a lantern on it —, and the round crowns of trees,
// stamped about their trunks row by row. Pure.

/** Where a character stands in a layer. */
export type TModelCell = readonly [col: number, row: number];

/** What is drawn on a layer: a character in some cells, or a crown about its trunk. */
export type TModelStamp =
  | { readonly char: string; readonly cells: readonly TModelCell[] }
  | {
      readonly char: string;
      readonly trunks: readonly TModelCell[];
      /**
       * The crown's half-width on the trunk's own row, then on the rows one
       * away from it north and south, then two...
       */
      readonly half_widths: readonly number[];
      /** What stands in the crown's middle; the crown's own character when omitted. */
      readonly core?: string;
    };

/** The cells of a round crown about its trunk, the trunk's own among them. */
function crownCells([col, row]: TModelCell, half_widths: readonly number[]): TModelCell[] {
  return half_widths.flatMap((half, away) =>
    (away === 0 ? [0] : [-away, away]).flatMap((dr) =>
      Array.from({ length: half * 2 + 1 }, (_, i): TModelCell => [col - half + i, row + dr]),
    ),
  );
}

/** A layer of `cols` by `rows` with only the stamps on it, the later over the earlier. */
export function stampedLayer(cols: number, rows: number, stamps: readonly TModelStamp[]): string[] {
  const picture: string[][] = Array.from({ length: rows }, () => Array.from({ length: cols }, () => "."));
  const draw = (char: string, cells: readonly TModelCell[]): void => {
    for (const [col, row] of cells) {
      if (picture[row]?.[col] === undefined) {
        throw new Error(`Stamp '${char}' at [${col}, ${row}] is outside its ${cols} by ${rows} layer`);
      }
      picture[row][col] = char;
    }
  };
  for (const stamp of stamps) {
    if ("cells" in stamp) {
      draw(stamp.char, stamp.cells);
      continue;
    }
    for (const trunk of stamp.trunks) {
      draw(stamp.char, crownCells(trunk, stamp.half_widths));
      draw(stamp.core ?? stamp.char, [trunk]);
    }
  }
  return picture.map((row) => row.join(""));
}
