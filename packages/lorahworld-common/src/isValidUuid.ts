import { z } from "zod";

const uuidSchema = z.string().uuid();

/** Whether a value is a string holding a well-formed UUID. */
export function isValidUuid(value: unknown): value is string {
  return uuidSchema.safeParse(value).success;
}

export default isValidUuid;
