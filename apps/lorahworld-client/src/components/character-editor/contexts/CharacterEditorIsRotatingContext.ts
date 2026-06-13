import { createContext, type Dispatch, type SetStateAction } from "react";

export const CharacterEditorIsRotatingContext = createContext<boolean | null>(null);
export const CharacterEditorDispatchIsRotatingContext = createContext<Dispatch<SetStateAction<boolean>>>(() => {
  throw new Error("Not within CharacterEditorDispatchIsRotatingContext.Provider render tree!")
});
