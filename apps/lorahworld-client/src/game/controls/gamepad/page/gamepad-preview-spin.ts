"use client";

// gamepad-preview-spin.ts
//
// The right stick turning a preview on a page — the character editor's
// model — side to side. The preview registers how it turns while it is
// mounted (`useGamepadPreviewSpin`); the page navigator spins whichever is
// registered, and its hint says so while one is.

import { useEffect, useSyncExternalStore, type RefObject } from "react";
import type { Object3D } from "three";

type SpinHandler = (radians: number) => void;

let handler: SpinHandler | null = null;
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) {
    listener();
  }
}

/** Make `spin` what the right stick turns; returns the unregister. */
export function registerGamepadPreviewSpin(spin: SpinHandler): () => void {
  handler = spin;
  notify();
  return (): void => {
    if (handler === spin) {
      handler = null;
      notify();
    }
  };
}

/** Turn the registered preview by `radians`; whether there was one. */
export function spinGamepadPreview(radians: number): boolean {
  if (!handler) {
    return false;
  }
  handler(radians);
  return true;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return (): void => {
    listeners.delete(listener);
  };
}

/** Whether a preview is there for the right stick to turn. */
export function useHasGamepadPreviewSpin(): boolean {
  return useSyncExternalStore(subscribe, () => handler !== null, () => false);
}

/** While mounted, the right stick turns `ref`'s object about its up axis. */
export function useGamepadPreviewSpin(ref: RefObject<Object3D | null>): void {
  useEffect(
    () =>
      registerGamepadPreviewSpin((radians: number): void => {
        if (ref.current) {
          ref.current.rotation.y += radians;
        }
      }),
    [ref],
  );
}
