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

/**
 * The nose grows from (and scales about) this height on the face: low,
 * level with the bottoms of the eyes, so the features sit close together
 * in the lower half of a round face.
 */
export const NOSE_ANCHOR_Y: number = -0.12;

// Every nose is small and soft — a little rounded nub rather than a
// sculpted nose, its bridge sunk into the face so it barely shows — and the
// styles differ in the shape of that nub.

const buttonNose: NoseStyleDefinition = {
  id: "button",
  label: "Button",
  description: "A tiny, round button of a nose.",
  bridge: {
    top: { x: 0, y: -0.06, out: -0.045, radii: [0.02, 0.02, 0.02] },
    bottom: { x: 0, y: -0.13, out: -0.008, radii: [0.03, 0.03, 0.03] },
  },
  tip: { x: 0, y: -0.15, out: 0.006, radii: [0.048, 0.04, 0.04] },
  nostrils: { x: 0.036, y: -0.165, out: -0.016, radii: [0.026, 0.022, 0.024] },
  hump: null,
  blend: 0.04,
};

const pointedNose: NoseStyleDefinition = {
  id: "pointed",
  label: "Pointed",
  description: "A little nose coming to a neat tip.",
  bridge: {
    top: { x: 0, y: -0.05, out: -0.04, radii: [0.018, 0.018, 0.018] },
    bottom: { x: 0, y: -0.14, out: 0.03, radii: [0.02, 0.02, 0.02] },
  },
  tip: { x: 0, y: -0.155, out: 0.04, radii: [0.026, 0.03, 0.03] },
  nostrils: { x: 0.032, y: -0.17, out: -0.016, radii: [0.022, 0.02, 0.022] },
  hump: null,
  blend: 0.03,
};

const broadNose: NoseStyleDefinition = {
  id: "broad",
  label: "Broad",
  description: "A wide, soft nose with round nostrils.",
  bridge: {
    top: { x: 0, y: -0.06, out: -0.045, radii: [0.025, 0.025, 0.025] },
    bottom: { x: 0, y: -0.13, out: -0.005, radii: [0.038, 0.038, 0.038] },
  },
  tip: { x: 0, y: -0.155, out: 0.008, radii: [0.058, 0.044, 0.042] },
  nostrils: { x: 0.058, y: -0.165, out: -0.014, radii: [0.036, 0.03, 0.03] },
  hump: null,
  blend: 0.04,
};

const upturnedNose: NoseStyleDefinition = {
  id: "upturned",
  label: "Upturned",
  description: "A little ski-slope nose tilted up at the tip.",
  bridge: {
    top: { x: 0, y: -0.065, out: -0.045, radii: [0.018, 0.018, 0.018] },
    bottom: { x: 0, y: -0.12, out: 0.0, radii: [0.026, 0.026, 0.026] },
  },
  tip: { x: 0, y: -0.13, out: 0.025, radii: [0.038, 0.034, 0.036] },
  nostrils: { x: 0.034, y: -0.148, out: -0.012, radii: [0.024, 0.02, 0.024] },
  hump: null,
  blend: 0.035,
};

const romanNose: NoseStyleDefinition = {
  id: "roman",
  label: "Roman",
  description: "A longer nose with a gentle bump and a downturned tip.",
  bridge: {
    top: { x: 0, y: -0.035, out: -0.035, radii: [0.024, 0.024, 0.024] },
    bottom: { x: 0, y: -0.15, out: 0.03, radii: [0.026, 0.026, 0.026] },
  },
  tip: { x: 0, y: -0.17, out: 0.03, radii: [0.036, 0.04, 0.036] },
  nostrils: { x: 0.038, y: -0.178, out: -0.016, radii: [0.026, 0.022, 0.026] },
  hump: { x: 0, y: -0.07, out: 0.022, radii: [0.024, 0.03, 0.024] },
  blend: 0.03,
};

const dotNose: NoseStyleDefinition = {
  id: "dot",
  label: "Dot",
  description: "Barely a nose at all: a tiny rounded tip, like a cartoon.",
  bridge: null,
  tip: { x: 0, y: -0.14, out: -0.006, radii: [0.026, 0.02, 0.022] },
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
