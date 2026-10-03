import type { HairStyle } from "@lorahworld/common/player";
import { validHairTypes } from "@lorahworld/common/player";
import type { HairStyleDefinition } from "./HairStyleDefinition";
import { shortHair } from "./short";
import { buzzHair } from "./buzz";
import { fadeHair } from "./fade";
import { comboverHair } from "./combover";
import { undercutHair } from "./undercut";
import { slickedHair } from "./slicked";
import { quiffHair } from "./quiff";
import { sweptHair } from "./swept";
import { spikyHair } from "./spiky";
import { curlyHair } from "./curly";
import { afroHair } from "./afro";
import { dreadlocks } from "./dreads";
import { mohawk } from "./mohawk";
import { bobHair } from "./bob";
import { longHair } from "./long";
import { longSweptHair } from "./long-swept";
import { halfUpHair } from "./half-up";
import { ponytail } from "./ponytail";
import { highPonytail } from "./high-ponytail";
import { pigtails } from "./pigtails";
import { frenchBraids } from "./french-braids";
import { bun } from "./bun";
import { bald } from "./bald";

/**
 * Every hair style, keyed by the shared schema's ids. The `Record` keeps it
 * exhaustive: a new id in `validHairTypes` is a type error here until it has
 * a definition.
 */
export const HAIR_STYLE_REGISTRY: Readonly<Record<HairStyle, HairStyleDefinition>> = {
  short: shortHair,
  buzz: buzzHair,
  fade: fadeHair,
  combover: comboverHair,
  undercut: undercutHair,
  slicked: slickedHair,
  quiff: quiffHair,
  swept: sweptHair,
  spiky: spikyHair,
  curly: curlyHair,
  afro: afroHair,
  dreads: dreadlocks,
  mohawk,
  bob: bobHair,
  long: longHair,
  long_swept: longSweptHair,
  half_up: halfUpHair,
  ponytail,
  high_ponytail: highPonytail,
  pigtails,
  french_braids: frenchBraids,
  bun,
  bald,
};

export function getHairStyle(hairStyle: HairStyle): HairStyleDefinition {
  return HAIR_STYLE_REGISTRY[hairStyle];
}

/** The styles in the order the schema lists them (the editor's button order). */
export const HAIR_STYLES: readonly HairStyleDefinition[] = validHairTypes.map(
  (hairStyle: HairStyle): HairStyleDefinition => HAIR_STYLE_REGISTRY[hairStyle],
);

export default HAIR_STYLE_REGISTRY;
