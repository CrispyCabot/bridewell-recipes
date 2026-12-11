import type { ParsedRecipe } from './ParsedRecipe.js';

type Part = 'intro' | 'ingredients' | 'steps' | 'notes';

const HEADERS: [Part, RegExp][] = [
  ['ingredients', /^(ingredients?|what you('| wi)ll need|you('| wi)ll need)\b/i],
  ['steps', /^(directions|instructions|steps|method|preparation|how to make( it)?)\b/i],
  ['notes', /^(notes?|tips?|notes and tips|cook'?s notes?)\b/i],
];

const BULLET = /^\s*([-*•▪▢☐●◦]|\d+[.)]|step\s*\d+[:.)]?)\s*/i;
const QUANTITY = /^([\d¼-¾⅐-⅞]|a |an |one |two |three |pinch|dash|handful|half )/i;

function headerOf(line: string): Part | null {
  const words = line.replace(/[:\-–]+$/, '').trim();
  if (words.length > 40) return null;
  for (const [part, pattern] of HEADERS) if (pattern.test(words)) return part;
  return null;
}

const stripBullet = (line: string) => line.replace(BULLET, '').trim();
const looksLikeIngredient = (line: string) => line.length <= 90 && QUANTITY.test(stripBullet(line));

export function parseRecipeText(text: string): ParsedRecipe {
  const lines = text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l !== '');

  const parts: Record<Part, string[]> = { intro: [], ingredients: [], steps: [], notes: [] };
  let title = '';
  let current: Part = 'intro';
  const hasHeaders = lines.some((l) => headerOf(l) !== null);

  for (const line of lines) {
    const header = headerOf(line);
    if (header !== null) {
      current = header;
      continue;
    }
    if (title === '' && line.length <= 120) {
      title = line;
      continue;
    }
    if (hasHeaders) {
      parts[current].push(line);
    } else {
      parts[looksLikeIngredient(line) ? 'ingredients' : parts.ingredients.length > 0 ? 'steps' : 'intro'].push(line);
    }
  }

  return {
    title,
    overview: parts.intro.join('\n'),
    ingredients: parts.ingredients.map(stripBullet).join('\n'),
    steps: parts.steps.map(stripBullet).join('\n'),
    notes: parts.notes.join('\n'),
  };
}
