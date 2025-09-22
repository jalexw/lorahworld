import { useMemo } from "react";

function useDebug(): boolean {
  return useMemo(() => process.env.NODE_ENV === 'development', []);
}

export default useDebug;
