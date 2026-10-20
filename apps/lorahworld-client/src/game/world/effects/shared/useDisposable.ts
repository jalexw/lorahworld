"use client";

import { useEffect, useMemo, type DependencyList } from "react";

/**
 * A geometry or material made once and shared by several meshes of an
 * effect (so animating its opacity fades them all), disposed when the
 * effect unmounts or its inputs change. R3F only disposes what it created
 * from JSX, never objects handed to it as props.
 */
export default function useDisposable<T extends { dispose: () => void }>(
  create: () => T,
  deps: DependencyList,
): T {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const disposable: T = useMemo(create, deps);
  useEffect(() => (): void => disposable.dispose(), [disposable]);
  return disposable;
}
