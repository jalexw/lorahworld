"use client";

import { useEffect, useRef } from "react";
import { usePlayerStore } from "@/stores/usePlayerStore";
import useGameConnection from "@/game/hooks/useGameConnection";
import useDebug from "@/hooks/useDebug";
import { ClientControlsInput } from "@lorahworld/common/ClientControlsInput";

export function useSocket() {
  const debug = useDebug();

  const socketRef = useGameConnection();
  const {
    setLocalPlayer,
    updateRemotePlayer,
    addRemotePlayer,
    removeRemotePlayer,
    localPlayer
  } = usePlayerStore();

  useEffect(() => {
    const socket = socketRef.io;

    // Handle connection
    socket.on("connect", () => {
      console.log("Connected to server:", socket.id);
    });

    // Handle player joined
    socket.on("playerJoined", (data) => {
      const { username, appearance, spawn_location } = data;
      addRemotePlayer({
        position: spawn_location,
        velocity: [0, 0, 0],
        isMoving: false,
        currentAnimation: "idle",
        appearance,
        username,
      });
    });

    // Handle player moved
    socket.on("playerMoved", (data) => {
      if (debug) {
        console.log("Player moved:", data);
      }
      const { username, position, velocity, animation } = data;
      updateRemotePlayer(username, {
        position,
        velocity,
        currentAnimation: animation,
        isMoving: animation === "walking",
      });
    });

    // Handle player left
    socket.on("playerLeft", (username: string) => {
      if (typeof username !== 'string') {
        throw new TypeError("Expected 'username' to be a string!")
      }
      if (debug) {
        console.log("Player left:", username);
      }
      removeRemotePlayer(username);
    });

    // Handle initial game state
    // socket.on("gameState", (data) => {
    //   data.players.forEach((player: any) => {
    //     addRemotePlayer({
    //       id: player.id,
    //       position: player.position,
    //       velocity: [0, 0, 0],
    //       isMoving: false,
    //       currentAnimation: player.animation,
    //       appearance: player.appearance,
    //       username: player.username,
    //     });
    //   });
    // });

    // Cleanup
    return () => {
      socket.disconnect();
    };
  }, [addRemotePlayer, updateRemotePlayer, removeRemotePlayer]);

  const joinGame = (username: string, appearance: any) => {
    const socket_id: string | undefined = socketRef?.io.id;
    if (socketRef && socket_id) {
      if (debug) {
        console.log("Joining game with username:", username);
      }
      const game_server_url = socketRef.game_server_url;
      socketRef.io.emit("playerJoin", { username, appearance, type: "join", game_server_url });
      // Set local player
      setLocalPlayer({
        username,
        position: [0, 0, 0],
        velocity: [0, 0, 0],
        isMoving: false,
        currentAnimation: "idle",
        appearance,
      });
    }
  };

  const sendMovement = (inputs: ClientControlsInput) => {
    if (socketRef && localPlayer) {
      socketRef.io.emit("playerMove", inputs);
      return;
    } else {
      if (debug) {
        console.log("No socket or local player");
      }
    }
  };

  return { joinGame, sendMovement, socket_id: socketRef.io.id };
}
