export const validHairTypes = [
  "short",
  "long",
  "dreads",
  "curly",
  "spiky",
  "bald",
] as const satisfies readonly string[];

export type HairStyle = (typeof validHairTypes)[number];

export default validHairTypes;
