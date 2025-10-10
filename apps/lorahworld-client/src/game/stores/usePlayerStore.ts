"use client";

import { create } from "zustand";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";

export interface PlayerState {
  position: [number, number, number];
  velocity: [number, number, number];
  isMoving: boolean;
  currentAnimation: string;
  appearance: PlayerAppearanceDefinition;
  username: string;
}

export interface PlayerStoreState {
  // Local player
  localPlayer: PlayerState | null;

  // Other players
  remotePlayers: Map<string, PlayerState>;

  // Actions
  setLocalPlayer: (player: PlayerState) => void;
  updateLocalPlayerMovement: (position: [number, number, number], velocity: [number, number, number]) => void;
  updateLocalPlayerAnimation: (animation: string) => void;
  setLocalPlayerMoving: (isMoving: boolean) => void;

  // Remote players
  updateRemotePlayer: (username: string, playerState: Partial<PlayerState>) => void;
  removeRemotePlayer: (username: string) => void;
  addRemotePlayer: (player: PlayerState) => void;
}

export const usePlayerStore = create<PlayerStoreState>((set, get) => ({
  localPlayer: null,
  remotePlayers: new Map(),

  setLocalPlayer: (player: PlayerState) =>
    set({ localPlayer: player }),

  updateLocalPlayerMovement: (position: [number, number, number], velocity: [number, number, number]) =>
    set((state) => ({
      localPlayer: state.localPlayer
        ? { ...state.localPlayer, position, velocity }
        : null
    })),

  updateLocalPlayerAnimation: (animation: string) =>
    set((state) => ({
      localPlayer: state.localPlayer
        ? { ...state.localPlayer, currentAnimation: animation }
        : null
    })),

  setLocalPlayerMoving: (isMoving: boolean) =>
    set((state) => ({
      localPlayer: state.localPlayer
        ? { ...state.localPlayer, isMoving }
        : null
    })),

  updateRemotePlayer: (username: string, playerState: Partial<PlayerState>) =>
    set((state) => {
      const newRemotePlayers = new Map(state.remotePlayers);
      const existingPlayer = newRemotePlayers.get(username);
      if (existingPlayer) {
        newRemotePlayers.set(username, { ...existingPlayer, ...playerState });
      }
      return { remotePlayers: newRemotePlayers };
    }),

  addRemotePlayer: (player: PlayerState) =>
    set((state) => {
      const newRemotePlayers = new Map(state.remotePlayers);
      newRemotePlayers.set(player.username, player);
      return { remotePlayers: newRemotePlayers };
    }),

  removeRemotePlayer: (username: string) =>
    set((state) => {
      const newRemotePlayers = new Map(state.remotePlayers);
      newRemotePlayers.delete(username);
      return { remotePlayers: newRemotePlayers };
    }),
}));

export default usePlayerStore;
