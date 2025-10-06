"use client";

import { create } from "zustand";
import type { PlayerAppearanceDefinition } from "@lorahworld/common/player";

export interface PlayerState {
  id: string;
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
  updateLocalPlayerPosition: (position: [number, number, number]) => void;
  updateLocalPlayerAnimation: (animation: string) => void;
  setLocalPlayerMoving: (isMoving: boolean) => void;

  // Remote players
  updateRemotePlayer: (playerId: string, playerState: Partial<PlayerState>) => void;
  removeRemotePlayer: (playerId: string) => void;
  addRemotePlayer: (player: PlayerState) => void;
}

export const usePlayerStore = create<PlayerStoreState>((set, get) => ({
  localPlayer: null,
  remotePlayers: new Map(),

  setLocalPlayer: (player: PlayerState) =>
    set({ localPlayer: player }),

  updateLocalPlayerPosition: (position: [number, number, number]) =>
    set((state) => ({
      localPlayer: state.localPlayer
        ? { ...state.localPlayer, position, velocity: [0, 0, 0] }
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

  updateRemotePlayer: (playerId: string, playerState: Partial<PlayerState>) =>
    set((state) => {
      const newRemotePlayers = new Map(state.remotePlayers);
      const existingPlayer = newRemotePlayers.get(playerId);
      if (existingPlayer) {
        newRemotePlayers.set(playerId, { ...existingPlayer, ...playerState });
      }
      return { remotePlayers: newRemotePlayers };
    }),

  addRemotePlayer: (player: PlayerState) =>
    set((state) => {
      const newRemotePlayers = new Map(state.remotePlayers);
      newRemotePlayers.set(player.id, player);
      return { remotePlayers: newRemotePlayers };
    }),

  removeRemotePlayer: (playerId: string) =>
    set((state) => {
      const newRemotePlayers = new Map(state.remotePlayers);
      newRemotePlayers.delete(playerId);
      return { remotePlayers: newRemotePlayers };
    }),
}));

export default usePlayerStore;
