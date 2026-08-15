export const validBodyTypes = [
  "male",
  "female",
] as const satisfies readonly string[];

export type BodyType = (typeof validBodyTypes)[number];

export default validBodyTypes;
