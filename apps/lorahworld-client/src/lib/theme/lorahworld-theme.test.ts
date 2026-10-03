import { describe, expect, test } from "bun:test";
import contrastRatio, { relativeLuminance } from "./contrast-ratio";
import {
  LORAHWORLD_DARK_PALETTE as palette,
  LORAHWORLD_THEME_STYLE,
} from "./lorahworld-theme";

describe("contrastRatio", () => {
  test("spans 1 (same colour) to 21 (black on white), in either order", () => {
    expect(contrastRatio("#123456", "#123456")).toBe(1);
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 10);
    expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 10);
  });

  test("refuses anything but an opaque #rrggbb colour", () => {
    expect(() => relativeLuminance("#fff")).toThrow(TypeError);
    expect(() => relativeLuminance("red")).toThrow(TypeError);
  });
});

describe("the Lorahworld palette", () => {
  test("builds the dark-mode override variables globals.css reads", () => {
    expect(LORAHWORLD_THEME_STYLE["--sv-theme-dark-background"]).toBeDefined();
    expect(LORAHWORLD_THEME_STYLE["--sv-theme-dark-primary"]).toBeDefined();
    expect(LORAHWORLD_THEME_STYLE["--sv-theme-dark-sidebar"]).toBe(palette.sidebar);
    // Only the dark scope: the client never renders in light mode.
    for (const variable of Object.keys(LORAHWORLD_THEME_STYLE)) {
      expect(variable.startsWith("--sv-theme-dark-")).toBe(true);
    }
  });

  // Text on each surface it sits on must stay readable (WCAG AA body text).
  const TEXT_PAIRS: ReadonlyArray<readonly [text: string, surface: string]> = [
    ["foreground", "background"],
    ["muted-foreground", "background"],
    ["card-foreground", "card"],
    ["muted-foreground", "card"],
    ["muted-foreground", "muted"],
    ["popover-foreground", "popover"],
    ["primary-foreground", "primary"],
    ["secondary-foreground", "secondary"],
    ["accent-foreground", "accent"],
    ["destructive-foreground", "destructive"],
    ["sidebar-foreground", "sidebar"],
    ["sidebar-primary-foreground", "sidebar-primary"],
    ["sidebar-accent-foreground", "sidebar-accent"],
  ];

  for (const [text, surface] of TEXT_PAIRS) {
    test(`${text} on ${surface} meets WCAG AA (4.5:1)`, () => {
      const ratio: number = contrastRatio(
        palette[text as keyof typeof palette],
        palette[surface as keyof typeof palette],
      );
      expect(ratio).toBeGreaterThanOrEqual(4.5);
    });
  }

  test("the focus ring stands out from the page (3:1 for UI components)", () => {
    expect(contrastRatio(palette.ring, palette.background)).toBeGreaterThanOrEqual(3);
  });
});
