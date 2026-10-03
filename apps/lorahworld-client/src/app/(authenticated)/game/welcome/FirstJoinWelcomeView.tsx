"use client";

import { useReducer, type ReactElement } from "react";
import Link from "next/link";
import { Button, cn } from "@schemavaults/ui";
import { Unplug, Users } from "lucide-react";
import type { LorahworldServerConfig } from "@lorahworld/common/LorahworldServerConfig";
import type { Character } from "@/lib/Character";
import useGameServerConfig from "@/hooks/useGameServerConfig";
import useLeaveGameServer from "@/hooks/useLeaveGameServer";
import useMyCharactersStore from "@/hooks/useMyCharactersStore";
import SkyBackdrop from "@/components/sky-backdrop/SkyBackdrop";
import WelcomeStepIndicator from "./WelcomeStepIndicator";
import CharacterNameStep from "./CharacterNameStep";
import CharacterLookStep from "./CharacterLookStep";
import ConfirmCharacterStep from "./ConfirmCharacterStep";
import {
  INITIAL_FIRST_JOIN_FLOW_STATE,
  firstJoinFlowReducer,
} from "./first-join-flow";

/**
 * The guided welcome for a player's first time on a server: a fullscreen page
 * (outside the dashboard chrome, like the game itself) that names their
 * character, picks a look and creates it, then sends them into the world. The
 * lobby redirects here when the server lists no characters for the player;
 * anyone can also reach it from the characters page's empty state.
 */
export default function FirstJoinWelcomeView(): ReactElement {
  const config: LorahworldServerConfig | null = useGameServerConfig();
  const characters: readonly Character[] | null = useMyCharactersStore(
    (store) => store.characters,
  );
  const leaveServer = useLeaveGameServer();
  const [state, dispatch] = useReducer(
    firstJoinFlowReducer,
    INITIAL_FIRST_JOIN_FLOW_STATE,
  );
  const hasCharacters: boolean = characters !== null && characters.length > 0;

  return (
    <main
      className={cn(
        "relative isolate min-h-screen w-full",
        "flex flex-col items-center justify-start gap-6 p-4 py-8 md:py-12",
      )}
    >
      <SkyBackdrop />
      <header className="flex max-w-xl flex-col items-center gap-2 text-center">
        <p className="font-display text-sm font-medium uppercase tracking-[0.2em] text-foreground/80">
          Welcome to
        </p>
        <h1 className="text-balance font-display text-3xl font-bold tracking-wide text-primary md:text-4xl">
          {config?.server_name ?? "Lorahworld"}
        </h1>
        <p className="text-muted-foreground">
          {hasCharacters
            ? "Let's make you another character."
            : "Looks like this is your first time here. Let's make you a character — it only takes a moment."}
        </p>
      </header>

      <WelcomeStepIndicator step={state.step} />

      <section
        aria-label="Create your character"
        className="w-full max-w-2xl rounded-lg border border-border bg-card p-4 shadow-sm md:p-6"
      >
        {state.step === "name" && (
          <CharacterNameStep
            name={state.name}
            error={state.nameError}
            onNameChange={(name): void => dispatch({ type: "setName", name })}
            onSubmit={(): void => dispatch({ type: "submitName" })}
          />
        )}
        {state.step === "look" && (
          <CharacterLookStep
            name={state.name}
            look={state.look}
            onChoosePreset={(preset): void =>
              dispatch({ type: "choosePreset", preset })
            }
            onRollRandom={(appearance): void =>
              dispatch({ type: "rollRandomLook", appearance })
            }
            onBack={(): void => dispatch({ type: "back" })}
            onContinue={(): void => dispatch({ type: "continueToConfirm" })}
          />
        )}
        {state.step === "confirm" && state.look !== null && (
          <ConfirmCharacterStep
            name={state.name}
            look={state.look}
            onBack={(): void => dispatch({ type: "back" })}
            onRejected={(reason): void =>
              dispatch({ type: "nameRejected", reason })
            }
          />
        )}
      </section>

      <footer className="flex flex-row flex-wrap items-center justify-center gap-2">
        {hasCharacters && (
          <Link href="/game/characters">
            <Button
              variant="ghost"
              size="sm"
              className="flex flex-row items-center gap-2 hover:cursor-pointer"
            >
              <Users className="h-4 w-4" /> Back to your characters
            </Button>
          </Link>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={leaveServer}
          className="flex flex-row items-center gap-2 text-muted-foreground hover:cursor-pointer"
        >
          <Unplug className="h-4 w-4" /> Leave server
        </Button>
      </footer>
    </main>
  );
}
