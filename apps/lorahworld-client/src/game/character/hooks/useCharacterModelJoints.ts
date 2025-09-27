"use client";

import BaseCharacterModelJointsContext from "@/contexts/BaseCharacterModelJointsContext";
import type { IPlayerModelShape } from "@lorahworld/common/player";
import { useContext } from "react";

function useCharacterModelJoints(): IPlayerModelShape {
  const joints = useContext(BaseCharacterModelJointsContext);
  if (!joints) {
    throw new Error("Failed to load player model shape from context! Is this within a BaseCharacterModelJointsContext.Provider?")
  }
  return joints;
}

export default useCharacterModelJoints;
