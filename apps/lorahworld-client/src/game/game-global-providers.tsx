"use client";

import PlayableCharacterBaseModelProvider from '@/providers/PlayableCharacterBaseModelProvider';
import type { PropsWithChildren, ReactElement } from 'react';

function GameGlobalProviders({ children }: PropsWithChildren): ReactElement {
  return (
    <PlayableCharacterBaseModelProvider>
      { children }
    </PlayableCharacterBaseModelProvider>
  )
}

export default GameGlobalProviders;
