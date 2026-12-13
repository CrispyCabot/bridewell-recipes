import { BOOK_FONT_FAMILIES, bookTheme, HEADING_SIZE_SCALE, listBlocks, MAX_COMMENTS_PER_RECIPE_IN_BOOK, richBlocks, type BookSection, type RichBlock, type RichRun } from '@br/shared';
import { thumbKeyOf } from '@br/shared';
import type { RecipeItem } from '../db/RecipeItem.js';
import type { BookContent } from './BookContent.js';
import { pageBorder, pageMarginsFor } from './border.js';

type Node = Record<string, unknown> | string;

const runs = (line: RichRun[]) => line.map((r) => ({ text: r.text, bold: r.bold }));

function blocks(list: RichBlock[]): Node[] {
  return list.map((b) => {
    if (b.type === 'bullets') return { ul: b.lines.map((l) => ({ text: runs(l) })), margin: [0, 0, 0, 6] };
    if (b.type === 'numbers') return { ol: b.lines.map((l) => ({ text: runs(l) })), margin: [0, 0, 0, 6] };
    if (b.type === 'heading') return { text: runs(b.lines[0] ?? []), bold: true, margin: [0, 4, 0, 2] };
    return { text: b.lines.flatMap((l, i) => (i === 0 ? runs(l) : [{ text: '\n' }, ...runs(l)])), margin: [0, 0, 0, 6] };
  });
}

const heading = (text: string): Node => ({ text, style: 'section' });

function photo(images: Map<string, string>, key: string, width: number): Node | null {
  const data = images.get(key);
  return data === undefined ? null : { image: data, fit: [width, width], alignment: 'center', margin: [0, 4, 0, 8] };
}

function recipeNodes(recipe: RecipeItem, content: BookContent, index: number): Node[] {
  const { book, images, names } = content;
  const has = (s: BookSection) => book.sections.includes(s);
  const nodes: Node[] = [
    {
      text: recipe.title,
      style: 'title',
      tocItem: true,
      ...(index > 0 && book.newPagePerRecipe ? { pageBreak: 'before' } : {}),
      ...(index > 0 && !book.newPagePerRecipe ? { margin: [0, 28, 0, 4] } : {}),
    },
  ];
  if (recipe.from !== '') nodes.push({ text: `From ${recipe.from}`, style: 'from' });

  if (has('photos') && recipe.mainPhoto !== null) {
    const main = photo(images, recipe.mainPhoto, 360);
    if (main !== null) nodes.push(main);
  }
  if (has('overview') && recipe.overview.trim() !== '') nodes.push(...blocks(richBlocks(recipe.overview)));

  const facts = [
    ['Type', recipe.type],
    ['Serves', recipe.serves],
    ['Prep', recipe.prepTime],
    ['Cook', recipe.cookTime],
  ].filter(([, v]) => v !== '');
  if (has('quickFacts') && facts.length > 0) {
    nodes.push({ text: facts.map(([k, v]) => `${k}: ${v}`).join('     '), style: 'facts' });
  }

  if (has('equipment') && recipe.equipment.trim() !== '') nodes.push(heading('Tools and equipment'), ...blocks(richBlocks(recipe.equipment)));
  if (recipe.ingredients.trim() !== '') nodes.push(heading('Ingredients'), ...blocks(listBlocks(recipe.ingredients, 'bullets')));
  if (recipe.steps.trim() !== '') nodes.push(heading('Steps'), ...blocks(listBlocks(recipe.steps, 'numbers')));
  if (has('notes') && recipe.notes.trim() !== '') nodes.push(heading('Notes and tips'), ...blocks(richBlocks(recipe.notes)));

  if (has('photos') && recipe.extraPhotos.length > 0) {
    const extras = recipe.extraPhotos.map((k) => photo(images, thumbKeyOf(k), 150)).filter((n) => n !== null);
    for (let i = 0; i < extras.length; i += 3) nodes.push({ columns: extras.slice(i, i + 3), columnGap: 10 });
  }

  if (has('comments')) {
    const comments = (content.comments.get(recipe.id) ?? []).filter((c) => c.parentId === null && c.text !== '').slice(0, MAX_COMMENTS_PER_RECIPE_IN_BOOK);
    if (comments.length > 0) {
      nodes.push(heading('From the family'));
      for (const c of comments) {
        nodes.push({ text: [{ text: `${names.get(c.authorId) ?? c.authorName}: `, bold: true }, { text: c.text, italics: true }], margin: [0, 0, 0, 6] });
      }
    }
  }
  return nodes;
}

export function bookDocument(content: BookContent, onPageCount: (pages: number) => void): Record<string, unknown> {
  const { book, images } = content;
  const cover: Node[] = [{ text: book.coverTitle, style: 'cover', margin: [0, 120, 0, 30] }];
  if (book.coverPhoto !== null) {
    const coverPhoto = photo(images, book.coverPhoto, 400);
    if (coverPhoto !== null) cover.push(coverPhoto);
  }
  if (book.coverYear !== '') cover.push({ text: book.coverYear, style: 'coverYear' });

  const front: Node[] = [];
  if (book.dedication.trim() !== '') {
    front.push({ text: '', pageBreak: 'before' }, ...blocks(richBlocks(book.dedication)).map((n) => (typeof n === 'string' ? n : { ...n, style: 'dedication' })));
  }
  if (book.tableOfContents) {
    front.push({ text: '', pageBreak: 'before' }, { toc: { title: { text: 'Recipes', style: 'title' } } });
  }

  const recipes = content.recipes.flatMap((r, i) => recipeNodes(r, content, i));

  const theme = bookTheme(book);
  const fonts = BOOK_FONT_FAMILIES[theme.font];
  const accent = theme.color;
  const scale = HEADING_SIZE_SCALE[theme.font];
  const headingStyle = (fontSize: number, extra: Record<string, unknown> = {}) => ({ font: fonts.heading, fontSize: Math.round(fontSize * scale), bold: true, ...extra });

  return {
    pageSize: 'LETTER',
    pageMargins: pageMarginsFor(theme.border),
    info: { title: book.coverTitle },
    content: [...cover, ...front, { text: '', pageBreak: 'before' }, ...recipes],
    background: (_page: number, size: { width: number; height: number }) => pageBorder(theme.border, accent, size),
    footer: (page: number, pages: number) => {
      onPageCount(pages);
      return page === 1 ? '' : { text: String(page), alignment: 'center', fontSize: 10, color: '#6b5e55', margin: [0, 6, 0, 0] };
    },
    defaultStyle: { font: fonts.body, fontSize: 12, lineHeight: 1.25, color: '#2b211c' },
    styles: {
      cover: headingStyle(34, { alignment: 'center', color: accent }),
      coverYear: headingStyle(20, { alignment: 'center', color: accent, margin: [0, 20, 0, 0] }),
      dedication: { fontSize: 15, italics: true, alignment: 'center' },
      title: headingStyle(24, { margin: [0, 0, 0, 4] }),
      from: { fontSize: 13, italics: true, color: '#6b5e55', margin: [0, 0, 0, 10] },
      facts: { fontSize: 12, bold: true, margin: [0, 2, 0, 10] },
      section: headingStyle(15, { color: accent, margin: [0, 10, 0, 4] }),
    },
  };
}
