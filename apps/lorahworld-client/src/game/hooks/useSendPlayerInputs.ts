"use client";

import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import { useCallback } from "react";
import useGameConnection from "@/game/hooks/useGameConnection";
import useUsername from "@/game/hooks/useUsername";

export type SimplifiedControlInputs = Omit<
  ClientControlsInput,
  "username" | "socket_id" | "type" | "timestamp"
>;
type PlayerInputsTransmitterFn = (inputs: SimplifiedControlInputs) => void;

function useSendPlayerInputs(): PlayerInputsTransmitterFn {
  const connection = useGameConnection();
  const username = useUsername();

  const sendInputs: PlayerInputsTransmitterFn = useCallback(
    (inputs: SimplifiedControlInputs) => {
      if (connection.io.connected && connection.io.id) {
        try {
          connection.io.emit("playerMove", {
            ...inputs,
            type: "input",
            username,
            timestamp: Date.now(),
            socket_id: connection.io.id,
          });
        } catch (e: unknown) {
          console.error("Error sending player inputs to game server: ", e);
        }
      } else {
        console.warn(
          "Socket is not connected to the server to send game inputs!",
        );
      }
    },
    [connection, username],
  );

  return sendInputs;
}

export { useSendPlayerInputs, useSendPlayerInputs as default };
