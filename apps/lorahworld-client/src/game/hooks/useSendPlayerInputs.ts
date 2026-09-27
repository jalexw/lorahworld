"use client";

import type { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";
import { useCallback, useMemo, useRef } from "react";
import useGameServerConnectionRef from "@/game/hooks/useGameServerConnectionRef";
import useDebug from "@/hooks/useDebug";
import usePhysicsEngine from "@/hooks/usePhysicsEngine";
import useActiveUserUid from "@/hooks/useActiveUserUid";

export type SimplifiedControlInputs = Omit<
  ClientControlsInput,
  "socket_id" | "type" | "timestamp" | "sequence"
>;
type PlayerInputsTransmitterFn = (
  inputs: SimplifiedControlInputs,
  deltaTimeSeconds: number,
) => void;

function useSendPlayerInputs(): PlayerInputsTransmitterFn {
  const debug: boolean = useDebug();
  const connectionRef = useGameServerConnectionRef();
  const uid = useActiveUserUid();
  const physicsEngine = usePhysicsEngine();
  const sequenceRef = useRef<number>(0);

  const verbose: boolean = useMemo(() => false, []);

  const sendInputs: PlayerInputsTransmitterFn = useCallback(
    (inputs: SimplifiedControlInputs, deltaTimeSeconds: number) => {
      if (!connectionRef.current) {
        return;
      }
      const connection = connectionRef.current;

      if (connection.io.connected && connection.io.id) {
        const socketId: string = connection.io.id;
        try {
          // Prediction advances on the same fixed timestep the server
          // simulates with: the engine accumulates real frame time and, right
          // before each fixed step it runs, hands the loop a turn to emit
          // exactly one input for that step. Prediction stays in lockstep
          // with the server regardless of display refresh rate (the server
          // consumes one input per fixed step too), reconciliation can replay
          // each unacknowledged input as one fixed step, and the engine
          // knows how far into the next step this frame sits so the
          // character can be drawn between steps.
          physicsEngine.step(deltaTimeSeconds, (): void => {
            const sequence = sequenceRef.current++;
            const playerMoveInputEvent: ClientControlsInput = {
              ...inputs,
              type: "input",
              uid,
              timestamp: Date.now(),
              socket_id: socketId,
              sequence,
            };

            if (debug && verbose) {
              console.log(
                "Emitting client controls input event: ",
                playerMoveInputEvent,
              );
            }

            connection.sendInputs(playerMoveInputEvent);

            // Client-side prediction: buffer the input for the step about
            // to run (and for replay on reconciliation)
            if (physicsEngine.hasPlayer(uid)) {
              physicsEngine.bufferInput(uid, playerMoveInputEvent);
            }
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
    [debug, verbose, physicsEngine, uid, connectionRef],
  );

  return sendInputs;
}

export { useSendPlayerInputs, useSendPlayerInputs as default };
