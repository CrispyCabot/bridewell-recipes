import { z } from 'zod';

export const BOOK_FONTS = ['classic', 'clean', 'elegant', 'handwritten'] as const;
export const BOOK_BORDERS = ['none', 'line', 'double', 'rounded', 'dashed', 'corners', 'swirlCorners', 'flourish'] as const;

export type BookFont = (typeof BOOK_FONTS)[number];
export type BookBorder = (typeof BOOK_BORDERS)[number];

export const BookFontSchema = z.enum(BOOK_FONTS);
export const BookBorderSchema = z.enum(BOOK_BORDERS);
export const BookColorSchema = z.string().regex(/^#[0-9a-f]{6}$/i, 'Pick a color');

export const BOOK_FONT_LABELS: Record<BookFont, string> = {
  classic: 'Classic',
  clean: 'Clean',
  elegant: 'Elegant',
  handwritten: 'Handwritten titles',
};

export const BOOK_BORDER_LABELS: Record<BookBorder, string> = {
  none: 'No border',
  line: 'Thin line',
  double: 'Double line',
  rounded: 'Rounded',
  dashed: 'Dashed',
  corners: 'Corners',
  swirlCorners: 'Swirl corners',
  flourish: 'Cursive flourish',
};

export const BOOK_COLOR_PRESETS: { name: string; hex: string }[] = [
  { name: 'Brick', hex: '#9a3412' },
  { name: 'Cranberry', hex: '#9f1239' },
  { name: 'Plum', hex: '#6b2d5c' },
  { name: 'Navy', hex: '#24406b' },
  { name: 'Teal', hex: '#0f5e63' },
  { name: 'Sage', hex: '#4d6b50' },
  { name: 'Forest', hex: '#2f5233' },
  { name: 'Mustard', hex: '#a16207' },
  { name: 'Cocoa', hex: '#6b4226' },
  { name: 'Charcoal', hex: '#3a3330' },
];

export const DEFAULT_BOOK_COLOR = '#9a3412';

const LEGACY_COLORS: Record<string, string> = { brick: '#9a3412', sage: '#4d6b50', navy: '#24406b', charcoal: '#3a3330' };

export const BOOK_FONT_FAMILIES: Record<BookFont, { body: string; heading: string }> = {
  classic: { body: 'Lora', heading: 'Lora' },
  clean: { body: 'Roboto', heading: 'Roboto' },
  elegant: { body: 'Lora', heading: 'Playfair Display' },
  handwritten: { body: 'Lora', heading: 'Caveat' },
};

export const HEADING_SIZE_SCALE: Record<BookFont, number> = { classic: 1, clean: 1, elegant: 1, handwritten: 1.35 };

export function bookTheme(book: { font?: string; border?: string; color?: string }): { font: BookFont; border: BookBorder; color: string } {
  const font = BOOK_FONTS.find((f) => f === book.font) ?? 'classic';
  const border = BOOK_BORDERS.find((b) => b === book.border) ?? 'none';
  const color = book.color === undefined ? DEFAULT_BOOK_COLOR : (LEGACY_COLORS[book.color] ?? (BookColorSchema.safeParse(book.color).success ? book.color : DEFAULT_BOOK_COLOR));
  return { font, border, color };
}
