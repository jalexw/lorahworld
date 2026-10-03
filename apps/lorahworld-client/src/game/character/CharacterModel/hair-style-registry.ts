/**
 * The hair style registry: every style an appearance may name, as data.
 *
 * This module is only a barrel. The pieces live in `hair-styles/`: the
 * `HairStyleDefinition` shape and geometry memoization, the shells and curl
 * clumps several styles share (`shared.ts`), one module per style, and the
 * `registry.ts` that keys them by the shared schema's ids.
 */
export type { HairStyleDefinition } from "./hair-styles/HairStyleDefinition";
export { memoizeGeometry } from "./hair-styles/HairStyleDefinition";

export {
  HAIR_STYLE_REGISTRY,
  HAIR_STYLES,
  getHairStyle,
} from "./hair-styles/registry";

export { shortHair } from "./hair-styles/short";
export { buzzHair } from "./hair-styles/buzz";
export { fadeHair } from "./hair-styles/fade";
export { comboverHair } from "./hair-styles/combover";
export { undercutHair } from "./hair-styles/undercut";
export { slickedHair } from "./hair-styles/slicked";
export { quiffHair } from "./hair-styles/quiff";
export { sweptHair } from "./hair-styles/swept";
export { spikyHair } from "./hair-styles/spiky";
export { curlyHair } from "./hair-styles/curly";
export { afroHair } from "./hair-styles/afro";
export { dreadlocks } from "./hair-styles/dreads";
export { mohawk } from "./hair-styles/mohawk";
export { bobHair } from "./hair-styles/bob";
export { longHair } from "./hair-styles/long";
export { longSweptHair } from "./hair-styles/long-swept";
export { halfUpHair } from "./hair-styles/half-up";
export { ponytail } from "./hair-styles/ponytail";
export { highPonytail } from "./hair-styles/high-ponytail";
export { pigtails } from "./hair-styles/pigtails";
export { frenchBraids } from "./hair-styles/french-braids";
export { bun } from "./hair-styles/bun";
export { bald } from "./hair-styles/bald";

export { default } from "./hair-styles/registry";
