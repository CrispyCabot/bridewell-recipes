import type { AskChoice } from './AskChoice.js';

export interface AskOptions<T> {
  title: string;
  message?: string;
  choices: AskChoice<T>[];
  cancelLabel?: string;
}
