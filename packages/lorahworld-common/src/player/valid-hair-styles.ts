/**
 * Every hair style an appearance may name, in the order the character editor
 * offers them.
 *
 * The client draws each one from its hair style registry
 * (`game/character/CharacterModel/hair-style-registry.ts`), which is keyed by
 * this list — adding an id here is a type error there until the style has
 * geometry. Ids are persisted in saved characters, so never rename or remove
 * one: an appearance naming an unknown style fails the shared schema.
 */
export const validHairTypes = [
  "short",
  "buzz",
  "fade",
  "combover",
  "undercut",
  "slicked",
  "quiff",
  "swept",
  "spiky",
  "curly",
  "afro",
  "dreads",
  "mohawk",
  "bob",
  "long",
  "long_swept",
  "half_up",
  "ponytail",
  "high_ponytail",
  "pigtails",
  "french_braids",
  "bun",
  "bald",
] as const satisfies readonly string[];

export type HairStyle = (typeof validHairTypes)[number];

export default validHairTypes;
