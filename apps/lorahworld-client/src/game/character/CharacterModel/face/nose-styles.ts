import { validNoseStyles, type NoseStyle } from "@lorahworld/common/player";
import type { Vec3 } from "./sdf";

/**
 * A blob of the nose: a height on the face (head space y), a sideways
 * offset (mirrored onto both sides when non-zero), and how far its centre
 * stands out in front of the face's surface there.
 */
export interface NoseBlob {
  readonly x: number;
  readonly y: number;
  /** Centre's distance in front of the face surface (negative = sunk in). */
  readonly out: number;
  readonly radii: Vec3;
}

/**
 * How one nose style is sculpted onto the face: blobs smoothly blended into
 * the head's field (so the nose grows out of the face with no seam), in
 * head space at nose size 1. The nose size scales every blob's size, its
 * standing-out and its distance from {@link NOSE_ANCHOR_Y}.
 */
export interface NoseStyleDefinition {
  readonly id: NoseStyle;
  readonly label: string;
  readonly description: string;
  /**
   * The bridge, a tapering rod from between the eyes (`top`) down to the
   * tip; none for a nose drawn as just a tip.
   */
  readonly bridge: {
    readonly top: NoseBlob;
    readonly bottom: NoseBlob;
  } | null;
  readonly tip: NoseBlob;
  /** The wings of the nostrils, mirrored either side of the tip. */
  readonly nostrils: NoseBlob | null;
  /** A bump partway down the bridge. */
  readonly hump: NoseBlob | null;
  /** How softly the nose's parts blend into each other and the face. */
  readonly blend: number;
}

/** The nose grows from (and scales about) this height on the face. */
export const NOSE_ANCHOR_Y: number = -0.04;

const buttonNose: NoseStyleDefinition = {
  id: "button",
  label: "Button",
  description: "A small, round nose.",
  bridge: {
    top: { x: 0, y: 0.06, out: -0.02, radii: [0.025, 0.025, 0.025] },
    bottom: { x: 0, y: -0.08, out: 0.0, radii: [0.035, 0.035, 0.035] },
  },
  tip: { x: 0, y: -0.1, out: 0.02, radii: [0.05, 0.045, 0.045] },
  nostrils: { x: 0.045, y: -0.115, out: -0.012, radii: [0.032, 0.028, 0.03] },
  hump: null,
  blend: 0.035,
};

const pointedNose: NoseStyleDefinition = {
  id: "pointed",
  label: "Pointed",
  description: "A narrow nose coming to a sharp tip.",
  bridge: {
    top: { x: 0, y: 0.07, out: -0.015, radii: [0.022, 0.022, 0.022] },
    bottom: { x: 0, y: -0.09, out: 0.045, radii: [0.025, 0.025, 0.025] },
  },
  tip: { x: 0, y: -0.105, out: 0.055, radii: [0.03, 0.035, 0.035] },
  nostrils: { x: 0.038, y: -0.12, out: -0.015, radii: [0.025, 0.022, 0.025] },
  hump: null,
  blend: 0.03,
};

const broadNose: NoseStyleDefinition = {
  id: "broad",
  label: "Broad",
  description: "A wide nose with full nostrils.",
  bridge: {
    top: { x: 0, y: 0.06, out: -0.02, radii: [0.03, 0.03, 0.03] },
    bottom: { x: 0, y: -0.08, out: 0.0, radii: [0.045, 0.045, 0.045] },
  },
  tip: { x: 0, y: -0.105, out: 0.022, radii: [0.062, 0.05, 0.048] },
  nostrils: { x: 0.068, y: -0.118, out: -0.01, radii: [0.042, 0.035, 0.035] },
  hump: null,
  blend: 0.035,
};

const upturnedNose: NoseStyleDefinition = {
  id: "upturned",
  label: "Upturned",
  description: "A little ski-slope nose tilted up at the tip.",
  bridge: {
    top: { x: 0, y: 0.05, out: -0.025, radii: [0.022, 0.022, 0.022] },
    bottom: { x: 0, y: -0.06, out: 0.01, radii: [0.03, 0.03, 0.03] },
  },
  tip: { x: 0, y: -0.075, out: 0.035, radii: [0.042, 0.038, 0.04] },
  nostrils: { x: 0.04, y: -0.095, out: -0.01, radii: [0.028, 0.024, 0.028] },
  hump: null,
  blend: 0.035,
};

const romanNose: NoseStyleDefinition = {
  id: "roman",
  label: "Roman",
  description: "A long nose with a strong bridge and a downturned tip.",
  bridge: {
    top: { x: 0, y: 0.08, out: -0.01, radii: [0.028, 0.028, 0.028] },
    bottom: { x: 0, y: -0.1, out: 0.04, radii: [0.032, 0.032, 0.032] },
  },
  tip: { x: 0, y: -0.125, out: 0.04, radii: [0.042, 0.048, 0.042] },
  nostrils: { x: 0.045, y: -0.135, out: -0.015, radii: [0.03, 0.026, 0.03] },
  hump: { x: 0, y: -0.01, out: 0.035, radii: [0.03, 0.035, 0.03] },
  blend: 0.03,
};

const dotNose: NoseStyleDefinition = {
  id: "dot",
  label: "Dot",
  description: "Barely a nose at all: a tiny rounded tip, like a cartoon.",
  bridge: null,
  tip: { x: 0, y: -0.08, out: -0.008, radii: [0.03, 0.024, 0.026] },
  nostrils: null,
  hump: null,
  blend: 0.03,
};

/**
 * Every nose style, keyed by the shared schema's ids; a new id in
 * `validNoseStyles` is a type error here until it has a definition.
 */
export const NOSE_STYLE_REGISTRY: Readonly<Record<NoseStyle, NoseStyleDefinition>> = {
  button: buttonNose,
  pointed: pointedNose,
  broad: broadNose,
  upturned: upturnedNose,
  roman: romanNose,
  dot: dotNose,
};

/** The styles in the schema's order (the editor's button order). */
export const NOSE_STYLES: readonly NoseStyleDefinition[] = validNoseStyles.map(
  (id: NoseStyle): NoseStyleDefinition => NOSE_STYLE_REGISTRY[id],
);
