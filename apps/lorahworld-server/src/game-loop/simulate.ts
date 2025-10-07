import LorahworldServerGameState, { type ILorahworldServerGameState } from "./game-state";

export default function simulate(state: LorahworldServerGameState): ILorahworldServerGameState {
  const inputs = state.latest_player_inputs;
  for (const input of Object.values(inputs)) {
    
  }
  
  return state;
}