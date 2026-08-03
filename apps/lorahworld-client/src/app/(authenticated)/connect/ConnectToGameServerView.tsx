"use client";

import type { ReactElement } from "react";
import GameServerConnectionForm from "@/components/game-server-connection-form";
import { Button, VisuallyHidden } from "@schemavaults/ui";
import { LogOut } from "lucide-react";
import Link from "next/link";

export interface ConnectToGameServerViewProps {
  default_game_server_url: string;
  allow_insecure_dev_uid: boolean;
}

function ExitToHomepage(): ReactElement {
  return (
    <div className="absolute top-4 right-4">
      <Link href="/">
        <Button className="flex items-center justify-center hover:cursor-pointer p-2">
          <LogOut className="w-4 md:w-6 h-4 md:h-6" />
          <VisuallyHidden>Exit to homepage</VisuallyHidden>
        </Button>
      </Link>
    </div>
  );
}

export default function ConnectToGameServerView({ default_game_server_url, allow_insecure_dev_uid }: ConnectToGameServerViewProps): ReactElement {
  return (
    <>
      <main className="flex flex-col items-center justify-start gap-4 md:gap-6 lg:gap-8">
        <h1 className="text-4xl font-bold py-8">@lorahworld/client</h1>

        <GameServerConnectionForm
          default_game_server_url={default_game_server_url}
          allow_insecure_dev_uid={allow_insecure_dev_uid}
          connect_submit_route="/game/lobby"
        />
      </main>
      <ExitToHomepage />
    </>
  )
}
