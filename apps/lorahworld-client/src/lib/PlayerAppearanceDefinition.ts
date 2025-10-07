import { createPlayerAppearanceDefinitionSchema } from "@lorahworld/common/player";
import { z } from "zod";

export const playerAppearanceDefinitionSchema =
  createPlayerAppearanceDefinitionSchema(z);
export default playerAppearanceDefinitionSchema;

export type { PlayerAppearanceDefinition } from "@lorahworld/common/player";
