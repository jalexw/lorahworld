import { z } from "zod";

const uuidSchema = z.string().uuid();

export default function isValidUuid(val: string): val is string {
  if (typeof val !== 'string') return false;
  return uuidSchema.safeParse(val).success;
}
