import { createContext, useContext } from 'react';

/**
 * Runs what an "Ouvir" button plays. With the sound off, it also shows "O som está desligado."
 * with the button to turn it on. Outside the provider it only plays.
 */
export const ListenContext = createContext<(play: () => void) => void>((play) => play());

/** For every button that plays something: `listen(() => play())`. */
export const useListen = () => useContext(ListenContext);
