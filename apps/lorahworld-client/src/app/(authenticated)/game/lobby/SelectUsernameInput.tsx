"use client";

import useGameServerConnectionRef from "@/hooks/useGameServerConnectionRef";
import useMyUsernameStore from "@/hooks/useMyUsernameStore";
import { InlineEdit, useToast } from "@schemavaults/ui";
import { useCallback, useState, type ReactElement } from "react";

export default function SelectUsernameInput(): ReactElement {
  const connectionRef = useGameServerConnectionRef();
  const { username: gameServerUsername } = useMyUsernameStore();
  const [value, setValue] = useState<string>(gameServerUsername ?? "")
  const isUsernameSetWithGameServer: boolean = typeof gameServerUsername === 'string' && gameServerUsername.length > 0;
  const { toast } = useToast();

  const onSaveError = useCallback((errMsg: string, description?: string): void => {
    console.error(errMsg);
    toast({
      title: errMsg,
      description,
      variant: 'destructive'
    });
  }, [toast])

  const onSave = useCallback(async (newUsername: string): Promise<void> => {
    if (isUsernameSetWithGameServer) {
      onSaveError("You have already set your username!", "You may not change your username after setting it.")
      return;
    }
    if (!connectionRef.current) {
      return;
    }
    const connection = connectionRef.current;
    connection.setUsername(newUsername);
    return;
  }, [onSaveError])

  return (
    <InlineEdit
      value={value}
      onValueChange={setValue}
      placeholder="<set desired username>"
      onSave={onSave}
    />
  )
}
