"use client";

import AllowInsecureDevUidAuthContext from "@/contexts/AllowInsecureDevUidAuthContext";
import { useContext } from "react";

export default function useInsecureDevUidAuthIsAllowed(): boolean {
  const insecureDevUidAuthAllowedContext = useContext(AllowInsecureDevUidAuthContext);
  if (typeof insecureDevUidAuthAllowedContext !== 'boolean') {
    throw new Error(
      "Failed to load context! Is this within AllowInsecureDevUidAuthContext.Provider render tree?"
    );
  }
  return insecureDevUidAuthAllowedContext;
}
