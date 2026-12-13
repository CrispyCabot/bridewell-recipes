import { createContext, useContext } from 'react';
import type { AskOptions } from './AskOptions.js';
import type { ConfirmOptions } from './ConfirmOptions.js';

export type Ask = <T>(options: AskOptions<T>) => Promise<T | null>;

export const DialogContext = createContext<Ask | null>(null);

export function useAsk(): Ask {
  const ask = useContext(DialogContext);
  if (ask === null) throw new Error('useAsk needs a DialogProvider');
  return ask;
}

export function useConfirm(): (options: ConfirmOptions) => Promise<boolean> {
  const ask = useAsk();
  return async ({ title, message, confirmLabel, danger }) =>
    (await ask({ title, ...(message === undefined ? {} : { message }), choices: [{ label: confirmLabel, value: true, style: danger === true ? 'danger' : 'primary' }] })) === true;
}
