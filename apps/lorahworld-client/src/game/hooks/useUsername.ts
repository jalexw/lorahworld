"use client";

import useMyUsernameStore from "@/hooks/useMyUsernameStore";

export function useUsername(): string {
  const { username } = useMyUsernameStore();
  if (typeof username !== 'string' || username.length === 0) {
    throw new Error("Failed to resolve username configured for game server!");
  }
  return username;
}

export default useUsername;
