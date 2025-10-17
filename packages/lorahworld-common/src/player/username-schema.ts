import type { z as zod } from "zod";

const MIN_USERNAME_LENGTH = 3;
const MAX_USERNAME_LENGTH = 32;

export function createUsernameSchema(z: typeof zod) {
  return z
    .string()
    .min(
      MIN_USERNAME_LENGTH,
      `Username must be at least ${MIN_USERNAME_LENGTH} letters long!`,
    )
    .max(
      MAX_USERNAME_LENGTH,
      `Username must be at most ${MAX_USERNAME_LENGTH} letters long!`,
    )
    .describe("Username that will be used to identify user to other players!");
}

export default createUsernameSchema;

export type Username = zod.infer<ReturnType<typeof createUsernameSchema>>;
