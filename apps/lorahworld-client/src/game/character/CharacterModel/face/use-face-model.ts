"use client";

import { useEffect, useMemo } from "react";
import {
  createFaceModel,
  disposeFaceModel,
  faceModelKey,
  type FaceModel,
} from "./face-model";
import type { FaceLayoutInput } from "./face-layout";

interface CachedFace {
  readonly model: FaceModel;
  users: number;
}

/**
 * Faces in use, by key: a face takes a few milliseconds to sculpt, and a
 * camp of goblins (or a lobby of identical default characters) share one.
 */
const FACE_CACHE = new Map<string, CachedFace>();

function release(key: string, cached: CachedFace): void {
  cached.users--;
  if (cached.users > 0) {
    return;
  }
  if (FACE_CACHE.get(key) === cached) {
    FACE_CACHE.delete(key);
  }
  // (A rig that rendered this face but has not committed yet keeps
  // working: a disposed geometry is simply uploaded again when drawn.)
  disposeFaceModel(cached.model);
}

/**
 * The face model for a face, shared by every mounted rig with the same
 * one and disposed when the last of them lets go.
 */
export function useFaceModel(input: FaceLayoutInput): FaceModel {
  const key: string = faceModelKey(input);
  const cached: CachedFace = useMemo(() => {
    const existing = FACE_CACHE.get(key);
    if (existing) {
      return existing;
    }
    const created: CachedFace = { model: createFaceModel(input), users: 0 };
    FACE_CACHE.set(key, created);
    return created;
    // The key captures every input the face is built from
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!FACE_CACHE.has(key)) {
      // Released by everyone between this render and its commit
      FACE_CACHE.set(key, cached);
    }
    cached.users++;
    return () => release(key, cached);
  }, [key, cached]);

  return cached.model;
}

export default useFaceModel;
