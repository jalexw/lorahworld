import GameServerApiServerIdContext from "@/contexts/GameServerApiServerIdContext";
import { useContext } from "react";

export default function useGameServerApiServerId(): string {
  const api_server_id = useContext(GameServerApiServerIdContext);
  if (typeof api_server_id !== "string" || !api_server_id) {
    throw new Error(
      "Failed to load game server API server id from context! Is this within a GameServerApiServerIdContext render tree?",
    );
  }
  return api_server_id;
}
