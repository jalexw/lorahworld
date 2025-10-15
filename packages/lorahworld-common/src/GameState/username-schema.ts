import { z as zod } from "zod";

export function createUsernameSchema(z: typeof zod) {
  const usernameSchema = z
    .string()
    .min(1, "Username may not be empty")
    .describe("A valid UTF-8 username");
  return usernameSchema;
}

export default createUsernameSchema;
