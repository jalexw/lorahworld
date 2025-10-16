"use client";

import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import { useCallback, useMemo } from "react";
import useGameConnection from "@/game/hooks/useGameConnection";
import useUsername from "@/game/hooks/useUsername";
import useDebug from "@/hooks/useDebug";

export type SimplifiedControlInputs = Omit<
  ClientControlsInput,
  "username" | "socket_id" | "type" | "timestamp"
>;
type PlayerInputsTransmitterFn = (inputs: SimplifiedControlInputs) => void;

function useSendPlayerInputs(): PlayerInputsTransmitterFn {
  const debug: boolean = useDebug();
  const connection = useGameConnection();
  const username = useUsername();

  const verbose: boolean = useMemo(() => false, []);

  const sendInputs: PlayerInputsTransmitterFn = useCallback(
    (inputs: SimplifiedControlInputs) => {
      if (connection.io.connected && connection.io.id) {
        try {
          const playerMoveInputEvent: ClientControlsInput = {
            ...inputs,
            type: "input",
            username,
            timestamp: Date.now(),
            socket_id: connection.io.id,
          };

          if (debug && verbose) {
            console.log(
              "Emitting client controls input event: ",
              playerMoveInputEvent,
            );
          }

          connection.io.emit("playerMove", playerMoveInputEvent);
        } catch (e: unknown) {
          console.error("Error sending player inputs to game server: ", e);
        }
      } else {
        console.warn(
          "Socket is not connected to the server to send game inputs!",
        );
      }
    },
    [connection, username, debug, verbose],
  );

  return sendInputs;
}

export { useSendPlayerInputs, useSendPlayerInputs as default };
