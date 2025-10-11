import {
  ILorahworldServerGameState,
  lorahworldServerGameStateSchema,
} from "./game-state-schema";

function isValidGameState(state: unknown): state is ILorahworldServerGameState {
  const parsed = lorahworldServerGameStateSchema.safeParse(state);
  return parsed.success;
}

export { isValidGameState, isValidGameState as default };
