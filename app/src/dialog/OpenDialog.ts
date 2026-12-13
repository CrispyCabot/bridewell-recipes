import type { AskOptions } from './AskOptions.js';

export interface OpenDialog {
  options: AskOptions<unknown>;
  resolve: (value: unknown) => void;
}
