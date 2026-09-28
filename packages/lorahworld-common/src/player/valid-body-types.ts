export const validBodyTypes = [
  "male",
  "female",
] as const satisfies readonly string[];

export type BodyType = (typeof validBodyTypes)[number];

export function isBodyType(value: unknown): value is BodyType {
  return (
    typeof value === "string" && (validBodyTypes as readonly string[]).includes(value)
  );
}

export default validBodyTypes;
