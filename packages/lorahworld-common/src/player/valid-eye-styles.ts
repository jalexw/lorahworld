/**
 * The eye styles a character can pick. Each one is drawn by the client's
 * eye style registry (`game/character/CharacterModel/eye-style-registry.ts`),
 * which the type below keeps exhaustive — adding an id here fails the client
 * typecheck until the style has geometry.
 */
export const validEyeTypes = [
  "round",
  "oval",
  "star",
  "heart",
  "cat",
  "square",
  "sleepy",
  "lashes",
] as const satisfies readonly string[];

export type EyeType = typeof validEyeTypes[number];

export default validEyeTypes;
