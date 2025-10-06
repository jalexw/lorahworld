import useConnectionSettings from "@/hooks/useConnectionSettings";
import useGameConnection from "./useGameConnection";

function useUsername(): string {
  const { username } = useConnectionSettings();
  return username;
}

export { useUsername, useUsername as default };
