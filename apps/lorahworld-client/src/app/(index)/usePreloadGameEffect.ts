"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function usePreloadGameEffect(): void {
  const router = useRouter();

  useEffect(() => {
    try {
      router.prefetch("/game")
    } catch (error) {
      console.error("Error prefetching game: ", error);
    }
  }, [router])

  return;
}
