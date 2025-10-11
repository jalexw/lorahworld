"use client";

import type { PropsWithChildren, ReactElement } from "react";
import ActivePreviewAnimationContext from "./providers/ActivePreviewAnimationContext";
import IsRotatingContextProvider from "./providers/IsRotatingContextProvider";
import CurrentAppearanceConfigContextProvider from "./providers/CurrentAppearanceConfigContextProvider";

export default function CharacterEditorProviders({
  children,
}: PropsWithChildren): ReactElement {
  return (
    <ActivePreviewAnimationContext>
      <IsRotatingContextProvider>
        <CurrentAppearanceConfigContextProvider>
          {children}
        </CurrentAppearanceConfigContextProvider>
      </IsRotatingContextProvider>
    </ActivePreviewAnimationContext>
  );
}
