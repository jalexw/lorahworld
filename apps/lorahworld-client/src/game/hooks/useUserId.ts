"use client";

import ControlledPlayerUserIdContext from "@/contexts/ControlledPlayerUserIdContext"
import { useContext } from "react"

export default function useUserId(): string {
  const uid: string | null = useContext(ControlledPlayerUserIdContext);
  if (typeof uid !== 'string' || !uid) {
    throw new Error("Faild to resolve your user ID from context! Is this within a ControlledPlayerUserIdContext render tree?")
  }
  return uid;
}
