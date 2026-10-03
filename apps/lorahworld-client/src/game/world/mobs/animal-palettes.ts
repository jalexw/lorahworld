// animal-palettes.ts
//
// The colours each variant of a mob type is drawn in. Which variants a type
// has lives in the common registry (`MobTypeDefinition.variants`); how each
// one looks lives here, one module per type under `animal-palettes/`, keyed
// by the common package's variant id unions, so a variant added there fails
// to typecheck until it is given a palette.

export { resolveMobPalette } from "./animal-palettes/resolve-mob-palette";
export {
  RABBIT_PALETTES,
  getRabbitPalette,
  type IRabbitPalette,
} from "./animal-palettes/rabbit-palette";
export { BEAR_PALETTES, getBearPalette, type IBearPalette } from "./animal-palettes/bear-palette";
export {
  TURKEY_PALETTES,
  getTurkeyPalette,
  type ITurkeyPalette,
} from "./animal-palettes/turkey-palette";
export {
  SHEEP_PALETTES,
  getSheepPalette,
  type ISheepPalette,
} from "./animal-palettes/sheep-palette";
export {
  MOUNTAIN_GOAT_PALETTES,
  getMountainGoatPalette,
  type IMountainGoatPalette,
} from "./animal-palettes/mountain-goat-palette";
export {
  PENGUIN_PALETTES,
  getPenguinPalette,
  type IPenguinPalette,
} from "./animal-palettes/penguin-palette";
export {
  CAMEL_PALETTES,
  getCamelPalette,
  type ICamelPalette,
} from "./animal-palettes/camel-palette";
