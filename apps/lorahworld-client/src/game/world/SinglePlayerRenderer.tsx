import { CharacterModel } from "@/game/character";
import useControlledPlayer from "@/hooks/useControlledPlayer";
import ControlledPlayer from "@/lib/ControlledPlayer";
import { ReactElement, ReactNode } from "react";

interface MeProps {
}

function SinglePlayerRenderer({ }: MeProps): ReactNode {

  const character = useControlledPlayer();

  if (!character) {
    return null;
  }

  return (
    <>
      <CharacterModel
        ref={character.modelRef}
        appearance={character.appearance}
      />
    </>
  );
}

export default SinglePlayerRenderer;
