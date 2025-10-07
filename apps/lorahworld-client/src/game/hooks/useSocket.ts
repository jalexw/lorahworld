"use client";

import { useEffect, useRef } from "react";
import { usePlayerStore } from "@/stores/usePlayerStore";
import useGameConnection from "@/game/hooks/useGameConnection";
import useDebug from "@/hooks/useDebug";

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
      const { playerId, username, position, appearance } = data;
      addRemotePlayer({
        id: playerId,
        position,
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
      const { playerId, position, velocity, animation } = data;
      updateRemotePlayer(playerId, {
        position,
        velocity,
        currentAnimation: animation,
        isMoving: animation === "walking",
      });
    });

    // Handle player left
    socket.on("playerLeft", (data) => {
      if (debug) {
        console.log("Player left:", data);
      }
      removeRemotePlayer(data.playerId);
    });

    // Handle initial game state
    socket.on("gameState", (data) => {
      data.players.forEach((player: any) => {
        addRemotePlayer({
          id: player.id,
          position: player.position,
          velocity: [0, 0, 0],
          isMoving: false,
          currentAnimation: player.animation,
          appearance: player.appearance,
          username: player.username,
        });
      });
    });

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
      socketRef.io.emit("playerJoin", { username, appearance });
      // Set local player
      setLocalPlayer({
        id: socket_id,
        position: [0, 0, 0],
        velocity: [0, 0, 0],
        isMoving: false,
        currentAnimation: "idle",
        appearance,
        username,
      });
    }
  };

  const sendMovement = (position: [number, number, number], velocity: [number, number, number], animation: string) => {
    if (debug) {
      console.log("Sending movement:", position, velocity, animation);
    }
    if (socketRef && localPlayer) {
      socketRef.io.emit("playerMove", {
        playerId: localPlayer.id,
        position,
        velocity,
        animation,
        timestamp: Date.now(),
      });
      return;
    } else {
      if (debug) {
        console.log("No socket or local player");
      }
    }
  };

  return { joinGame, sendMovement };
}
