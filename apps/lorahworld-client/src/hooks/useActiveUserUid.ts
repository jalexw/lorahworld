import ControlledPlayerUserIdContext from "@/contexts/ControlledPlayerUserIdContext";
import { useContext } from "react";

export default function useActiveUserUid(): string {
  const uid = useContext(ControlledPlayerUserIdContext);
  if (typeof uid !== 'string' || !uid) {
    throw new Error("Failed to load active user UID from context! Is this within a ControlledPlayerUserIdContext render tree?");
  }
  return uid;
}
