"use client";

import BaseCharacterModelJointsContext from "@/contexts/BaseCharacterModelJointsContext";
import {
  type IPlayerModelShape,
  PlayerModelShape,
} from "@lorahworld/common/player";
import { useMemo, type PropsWithChildren, type ReactElement } from "react";

function PlayableCharacterBaseModelProvider({
  children,
}: PropsWithChildren): ReactElement {
  const jointPositions: IPlayerModelShape = useMemo(
    () => new PlayerModelShape(),
    [],
  );

  return (
    <BaseCharacterModelJointsContext.Provider value={jointPositions}>
      {children}
    </BaseCharacterModelJointsContext.Provider>
  );
}

export default PlayableCharacterBaseModelProvider;
