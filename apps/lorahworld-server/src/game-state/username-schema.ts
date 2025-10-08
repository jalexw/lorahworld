import { z } from "zod";

export const usernameSchema = z
  .string()
  .min(1, "Username may not be empty")
  .describe("A valid UTF-8 username");

export default usernameSchema;
