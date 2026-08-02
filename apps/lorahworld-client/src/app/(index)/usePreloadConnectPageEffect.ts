"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function usePreloadConnectPageEffect(): void {
  const router = useRouter();

  useEffect(() => {
    try {
      router.prefetch("/connect")
    } catch (error) {
      console.error("Error prefetching game: ", error);
    }
  }, [router])

  return;
}
