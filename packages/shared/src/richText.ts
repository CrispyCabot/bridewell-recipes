import { splitLines } from './lines.js';
import type { RichBlock } from './RichBlock.js';
import type { RichRun } from './RichRun.js';

const BULLET = /^[-*•]\s+/;
const NUMBER = /^\d+[.)]\s+/;

export function richRuns(line: string): RichRun[] {
  return line
    .split(/(\*\*[^*]+\*\*)/)
    .filter((part) => part !== '')
    .map((part) => (part.startsWith('**') && part.endsWith('**') && part.length > 4 ? { text: part.slice(2, -2), bold: true } : { text: part, bold: false }));
}

export function isSubheading(line: string): boolean {
  return line.length <= 60 && line.endsWith(':');
}

export function richBlocks(text: string): RichBlock[] {
  const blocks: RichBlock[] = [];
  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    if (line === '') {
      blocks.push({ type: 'paragraph', lines: [] });
      continue;
    }
    const type: RichBlock['type'] = BULLET.test(line) ? 'bullets' : NUMBER.test(line) ? 'numbers' : 'paragraph';
    const runs = richRuns(line.replace(BULLET, '').replace(NUMBER, ''));
    const last = blocks.at(-1);
    if (last !== undefined && last.type === type && last.lines.length > 0) last.lines.push(runs);
    else blocks.push({ type, lines: [runs] });
  }
  return blocks.filter((b) => b.lines.length > 0);
}

export function listBlocks(text: string, type: 'bullets' | 'numbers'): RichBlock[] {
  const blocks: RichBlock[] = [];
  for (const line of splitLines(text)) {
    if (isSubheading(line)) {
      blocks.push({ type: 'heading', lines: [richRuns(line)] });
      continue;
    }
    const runs = richRuns(line.replace(BULLET, '').replace(NUMBER, ''));
    const last = blocks.at(-1);
    if (last !== undefined && last.type === type) last.lines.push(runs);
    else blocks.push({ type, lines: [runs] });
  }
  return blocks;
}
