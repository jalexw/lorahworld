/**
 * WCAG 2 contrast between two opaque "#rrggbb" colours: 1 (identical) up to
 * 21 (black on white). Body text wants at least 4.5, large text 3.
 */
export default function contrastRatio(a: string, b: string): number {
  const la: number = relativeLuminance(a);
  const lb: number = relativeLuminance(b);
  const [light, dark] = la > lb ? [la, lb] : [lb, la];
  return (light + 0.05) / (dark + 0.05);
}

/** WCAG relative luminance of an opaque "#rrggbb" colour, in [0, 1]. */
export function relativeLuminance(hex: string): number {
  const match: RegExpExecArray | null = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!match?.[1]) {
    throw new TypeError(`Expected a '#rrggbb' colour, received '${hex}'!`);
  }
  const value: number = Number.parseInt(match[1], 16);
  const [r, g, b] = [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff].map(
    (channel: number): number => {
      const c: number = channel / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    },
  ) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
