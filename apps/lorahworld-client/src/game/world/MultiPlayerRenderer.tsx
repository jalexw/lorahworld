"use client";

// import { type PlayerState, usePlayerStore } from "@/stores/usePlayerStore";
import { CharacterModel } from "@/game/character";
import { PlayerAppearanceDefinition } from "@lorahworld/common/player";
import { type ReactElement, type RefObject, useRef } from "react";
import type { Group } from "three";

interface MultiplayerGameSceneProps {}

type RemotePlayerModelRefs = Record<string, RefObject<Group>>;

export interface RemotePlayerProps {
  username: string;
  appearance: PlayerAppearanceDefinition;
}

function RemotePlayer({
  username,
  appearance,
}: RemotePlayerProps): ReactElement {
  const remoteCharacterModelRef = useRef<Group>(null);

  return (
    <CharacterModel
      key={username}
      appearance={appearance}
      ref={remoteCharacterModelRef}
    />
  );
}

export function MultiPlayerRenderer({}: MultiplayerGameSceneProps) {
  // const { remotePlayers } = usePlayerStore();
  const remotePlayerModelRefs: RefObject<RemotePlayerModelRefs | null> =
    useRef<RemotePlayerModelRefs | null>(null);

  if (!remotePlayerModelRefs.current) {
    remotePlayerModelRefs.current = {};
  }

  return (
    <>
      {/* Remote players */}
      {/*{Array.from(remotePlayers.values()).map((player) => (
        <RemotePlayer key={player.username} player={player} />
      ))}*/}
    </>
  );
}

export default MultiPlayerRenderer;
