import { z } from 'zod';

export const BOOK_FONTS = ['classic', 'clean', 'elegant', 'handwritten'] as const;
export const BOOK_BORDERS = ['none', 'line', 'double', 'corners'] as const;
export const BOOK_COLORS = ['brick', 'sage', 'navy', 'charcoal'] as const;

export type BookFont = (typeof BOOK_FONTS)[number];
export type BookBorder = (typeof BOOK_BORDERS)[number];
export type BookColor = (typeof BOOK_COLORS)[number];

export const BookFontSchema = z.enum(BOOK_FONTS);
export const BookBorderSchema = z.enum(BOOK_BORDERS);
export const BookColorSchema = z.enum(BOOK_COLORS);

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
  corners: 'Corners',
};

export const BOOK_COLOR_LABELS: Record<BookColor, string> = {
  brick: 'Brick',
  sage: 'Sage',
  navy: 'Navy',
  charcoal: 'Charcoal',
};

export const BOOK_COLOR_HEX: Record<BookColor, string> = {
  brick: '#9a3412',
  sage: '#4d6b50',
  navy: '#24406b',
  charcoal: '#3a3330',
};

export const BOOK_FONT_FAMILIES: Record<BookFont, { body: string; heading: string }> = {
  classic: { body: 'Lora', heading: 'Lora' },
  clean: { body: 'Roboto', heading: 'Roboto' },
  elegant: { body: 'Lora', heading: 'Playfair Display' },
  handwritten: { body: 'Lora', heading: 'Caveat' },
};

export const HEADING_SIZE_SCALE: Record<BookFont, number> = { classic: 1, clean: 1, elegant: 1, handwritten: 1.35 };

export function bookTheme(book: { font?: BookFont; border?: BookBorder; color?: BookColor }): { font: BookFont; border: BookBorder; color: BookColor } {
  return { font: book.font ?? 'classic', border: book.border ?? 'none', color: book.color ?? 'brick' };
}
