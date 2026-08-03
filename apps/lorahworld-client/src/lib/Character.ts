import { createCharacterSchema } from "@lorahworld/common/player";
import { z } from "zod";

export const characterSchema = createCharacterSchema(z);
export default characterSchema;

export type { Character } from "@lorahworld/common/player";
