"use client";

import { type PlayerState, usePlayerStore } from "@/stores/usePlayerStore";
import { CharacterModel } from "@/game/character";
import { type ReactElement, type RefObject, useRef } from "react";
import type { Group } from "three";

interface MultiplayerGameSceneProps {}

type RemotePlayerModelRefs = Record<string, RefObject<Group>>;

function RemotePlayer({ player }: { player: PlayerState }): ReactElement {
  const remoteCharacterModelRef = useRef<Group>(null);

  return (
    <CharacterModel
      key={player.username}
      appearance={player.appearance}
      ref={remoteCharacterModelRef}
    />
  );
}

export function MultiPlayerRenderer({}: MultiplayerGameSceneProps) {
  const { remotePlayers } = usePlayerStore();
  const remotePlayerModelRefs: RefObject<RemotePlayerModelRefs | null> =
    useRef<RemotePlayerModelRefs | null>(null);

  if (!remotePlayerModelRefs.current) {
    remotePlayerModelRefs.current = {};
  }

  return (
    <>
      {/* Remote players */}
      {Array.from(remotePlayers.values()).map((player) => (
        <RemotePlayer key={player.username} player={player} />
      ))}
    </>
  );
}

export default MultiPlayerRenderer;
