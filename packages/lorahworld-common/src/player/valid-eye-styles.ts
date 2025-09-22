
export const validEyeTypes = [
  "round",
  "oval",
  "star"
] as const satisfies readonly string[];

export type EyeType = typeof validEyeTypes[number];

export default validEyeTypes;
