import { createRequire } from 'node:module';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import PdfPrinter from 'pdfmake';
import vfs from 'pdfmake/build/vfs_fonts.js';
import type { BookContent } from './BookContent.js';
import { bookDocument } from './document.js';

function fontsourceFile(pkg: string, file: string): Buffer {
  const path = typeof __dirname === 'string'
    ? join(__dirname, 'node_modules', '@fontsource', pkg, 'files', file)
    : createRequire(import.meta.url).resolve(`@fontsource/${pkg}/files/${file}`);
  return readFileSync(path);
}

function family(pkg: string, weights: { normal: string; bold: string; italic: string; boldItalic: string }) {
  return {
    normal: fontsourceFile(pkg, `${pkg}-latin-${weights.normal}.woff`),
    bold: fontsourceFile(pkg, `${pkg}-latin-${weights.bold}.woff`),
    italics: fontsourceFile(pkg, `${pkg}-latin-${weights.italic}.woff`),
    bolditalics: fontsourceFile(pkg, `${pkg}-latin-${weights.boldItalic}.woff`),
  };
}

const vfsFont = (file: string) => Buffer.from(vfs[file] ?? '', 'base64');

let printer: PdfPrinter | null = null;

function getPrinter(): PdfPrinter {
  printer ??= new PdfPrinter({
    Roboto: {
      normal: vfsFont('Roboto-Regular.ttf'),
      bold: vfsFont('Roboto-Medium.ttf'),
      italics: vfsFont('Roboto-Italic.ttf'),
      bolditalics: vfsFont('Roboto-MediumItalic.ttf'),
    },
    Lora: family('lora', { normal: '400-normal', bold: '700-normal', italic: '400-italic', boldItalic: '700-italic' }),
    'Playfair Display': family('playfair-display', { normal: '400-normal', bold: '700-normal', italic: '400-italic', boldItalic: '700-italic' }),
    Caveat: family('caveat', { normal: '700-normal', bold: '700-normal', italic: '700-normal', boldItalic: '700-normal' }),
  });
  return printer;
}

export async function renderBook(content: BookContent): Promise<{ pdf: Buffer; pageCount: number }> {
  let pageCount = 0;
  const doc = getPrinter().createPdfKitDocument(bookDocument(content, (pages) => (pageCount = pages)));
  const pdf = await new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });
  return { pdf, pageCount };
}
