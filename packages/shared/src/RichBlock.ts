import type { RichRun } from './RichRun.js';

export interface RichBlock {
  type: 'paragraph' | 'bullets' | 'numbers' | 'heading';
  lines: RichRun[][];
}
