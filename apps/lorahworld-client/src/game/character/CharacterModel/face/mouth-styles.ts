import { validMouthStyles, type MouthStyle } from "@lorahworld/common/player";
import { SphereGeometry } from "three";
import {
  closedLips,
  grinBottom,
  openMouth,
  smileLift,
  tube,
  type MouthPart,
} from "./mouth-parts";
import type { Vec3 } from "./sdf";

export type { MouthPart, MouthPartColor } from "./mouth-parts";

export interface MouthStyleDefinition {
  readonly id: MouthStyle;
  readonly label: string;
  readonly description: string;
  /** The mouth's parts for a smile in [-1, 1] (fresh geometry each call). */
  readonly build: (smile: number) => MouthPart[];
}

const lipsMouth: MouthStyleDefinition = {
  id: "lips",
  label: "Lips",
  description: "A closed mouth; the smile bends its corners.",
  build: (smile) => closedLips(0.15, smileLift(smile, 0.04)),
};

const grinMouth: MouthStyleDefinition = {
  id: "grin",
  label: "Grin",
  description: "An open smile showing the top teeth.",
  build: (smile) => {
    const top = smileLift(smile, 0.042);
    return openMouth(0.17, top, grinBottom(top, 0.055 + 0.02 * Math.max(0, smile)), true);
  },
};

const openMouthStyle: MouthStyleDefinition = {
  id: "open",
  label: "Open",
  description: "A small, round open mouth.",
  build: (smile) => {
    const lift: number = smile * 0.012;
    const top = (t: number): number =>
      0.03 * Math.sqrt(Math.max(0, Math.sin(Math.PI * t))) + lift * Math.abs(2 * t - 1);
    const bottom = (t: number): number =>
      -0.035 * Math.sqrt(Math.max(0, Math.sin(Math.PI * t))) + lift * Math.abs(2 * t - 1);
    return openMouth(0.085, top, bottom, false);
  },
};

const smirkMouth: MouthStyleDefinition = {
  id: "smirk",
  label: "Smirk",
  description: "A lopsided half-smile, one corner raised.",
  build: (smile) => {
    const raise: number = 0.025 + 0.035 * Math.max(0, smile);
    const droop: number = 0.012 * Math.min(0, smile);
    return closedLips(0.15, (t: number): number => raise * t * t + droop * (1 - t) * (1 - t) - 0.008);
  },
};

const catMouth: MouthStyleDefinition = {
  id: "cat",
  label: "Cat",
  description: "A little curled ':3' mouth.",
  build: (smile) => {
    const corners: number = 0.012 + 0.012 * smile;
    const points: Vec3[] = [];
    const samples: number = 13;
    for (let index = 0; index < samples; index++) {
      const t: number = index / (samples - 1);
      const u: number = 2 * t - 1;
      points.push([u * 0.066, -0.02 * Math.abs(Math.sin(Math.PI * u)) + corners * u * u, 0.004]);
    }
    return [{ color: "mouthLine", geometry: tube(points, () => 0.008, 0.6) }];
  },
};

const cheekyMouth: MouthStyleDefinition = {
  id: "cheeky",
  label: "Cheeky",
  description: "An open grin with the tongue poking out.",
  build: (smile) => {
    const top = smileLift(smile, 0.042);
    const bottom = grinBottom(top, 0.055 + 0.018 * Math.max(0, smile));
    const tongue = new SphereGeometry(0.034, 12, 8)
      .scale(1, 0.8, 0.55)
      .translate(0.01, bottom(0.55) + 0.006, 0.008);
    return [...openMouth(0.16, top, bottom, true), { color: "tongue", geometry: tongue }];
  },
};

/**
 * Every mouth style, keyed by the shared schema's ids; a new id in
 * `validMouthStyles` is a type error here until it has a definition.
 */
export const MOUTH_STYLE_REGISTRY: Readonly<Record<MouthStyle, MouthStyleDefinition>> = {
  lips: lipsMouth,
  grin: grinMouth,
  open: openMouthStyle,
  smirk: smirkMouth,
  cat: catMouth,
  cheeky: cheekyMouth,
};

/** The styles in the schema's order (the editor's button order). */
export const MOUTH_STYLES: readonly MouthStyleDefinition[] = validMouthStyles.map(
  (id: MouthStyle): MouthStyleDefinition => MOUTH_STYLE_REGISTRY[id],
);
