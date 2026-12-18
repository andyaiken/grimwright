import { createContext, useContext } from 'react';

// Where the toast shows: a space a page's top bar keeps for it, so it doesn't cover the grimoire.
// The bar hands its element up when it's on screen, and null when it goes.
export const ToastSlotContext = createContext<(element: HTMLElement | null) => void>(() => null);

export const useToastSlotSetter = () => useContext(ToastSlotContext);
