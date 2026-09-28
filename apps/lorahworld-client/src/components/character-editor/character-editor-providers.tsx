"use client";

import type { PropsWithChildren, ReactElement } from "react";
import ActivePreviewAnimationContext from "./providers/ActivePreviewAnimationContext";
import ActivePreviewItemContextProvider from "./providers/ActivePreviewItemContextProvider";
import PreviewEquipmentContextProvider from "./providers/PreviewEquipmentContextProvider";
import IsRotatingContextProvider from "./providers/IsRotatingContextProvider";
import CurrentAppearanceConfigContextProvider from "./providers/CurrentAppearanceConfigContextProvider";
import CharacterEditorModeContext from "./contexts/CharacterEditorModeContext";
import type { CharacterEditorMode } from "./CharacterEditorMode";

export interface CharacterEditorProvidersProps extends PropsWithChildren {
  /** @see CharacterEditorMode. Defaults to `online`. */
  mode?: CharacterEditorMode;
}

export default function CharacterEditorProviders({
  children,
  mode = "online",
}: CharacterEditorProvidersProps): ReactElement {
  return (
    <CharacterEditorModeContext.Provider value={mode}>
      <ActivePreviewAnimationContext>
        <ActivePreviewItemContextProvider>
          <PreviewEquipmentContextProvider>
            <IsRotatingContextProvider>
              <CurrentAppearanceConfigContextProvider>
                {children}
              </CurrentAppearanceConfigContextProvider>
            </IsRotatingContextProvider>
          </PreviewEquipmentContextProvider>
        </ActivePreviewItemContextProvider>
      </ActivePreviewAnimationContext>
    </CharacterEditorModeContext.Provider>
  );
}
