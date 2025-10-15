import { z } from "zod";
import {
  type ILorahworldServerGameState,
  createLorahworldGameStateSchema,
} from "./game-state-schema";

function isValidGameState(state: unknown): state is ILorahworldServerGameState {
  const parsed = createLorahworldGameStateSchema(z).safeParse(state);
  return parsed.success;
}

export { isValidGameState, isValidGameState as default };
