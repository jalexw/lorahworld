"use client";

import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import { useCallback, useMemo, useRef } from "react";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useDebug from "@/hooks/useDebug";
import usePhysicsEngine from "@/hooks/usePhysicsEngine";
import useActiveUserUid from "@/hooks/useActiveUserUid";

export type SimplifiedControlInputs = Omit<
  ClientControlsInput,
  "username" | "socket_id" | "type" | "timestamp" | "sequence"
>;
type PlayerInputsTransmitterFn = (inputs: SimplifiedControlInputs) => void;

function useSendPlayerInputs(): PlayerInputsTransmitterFn {
  const debug: boolean = useDebug();
  const connectionRef = useGameServerConnectionRef();
  const uid = useActiveUserUid();
  const physicsEngine = usePhysicsEngine();
  const sequenceRef = useRef<number>(0);

  const verbose: boolean = useMemo(() => false, []);

  const sendInputs: PlayerInputsTransmitterFn = useCallback(
    (inputs: SimplifiedControlInputs) => {
      if (!connectionRef.current) {
        return;
      }
      const connection = connectionRef.current;

      if (connection.io.connected && connection.io.id) {
        try {
          const sequence = sequenceRef.current++;
          const playerMoveInputEvent: ClientControlsInput = {
            ...inputs,
            type: "input",
            uid,
            timestamp: Date.now(),
            socket_id: connection.io.id,
            sequence,
          };

          if (debug && verbose) {
            console.log(
              "Emitting client controls input event: ",
              playerMoveInputEvent,
            );
          }

          connection.sendInputs(playerMoveInputEvent);

          // Client-side prediction: buffer input and step locally
          if (physicsEngine.hasPlayer(uid)) {
            physicsEngine.bufferInput(uid, playerMoveInputEvent);
            physicsEngine.step(1 / 60);
          }
        } catch (e: unknown) {
          console.error("Error sending player inputs to game server: ", e);
        }
      } else {
        console.warn(
          "Socket is not connected to the server to send game inputs!",
        );
      }
    },
    [debug, verbose, physicsEngine],
  );

  return sendInputs;
}

export { useSendPlayerInputs, useSendPlayerInputs as default };
