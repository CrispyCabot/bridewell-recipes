import { dirname } from 'node:path';
import pdfmake from 'pdfmake';
import Roboto from 'pdfmake/fonts/Roboto.js';
import type { BookContent } from './BookContent.js';
import { bookDocument } from './document.js';

const fontsDir = dirname(Roboto.Roboto?.normal ?? '');

pdfmake.addFonts(Roboto);
pdfmake.setUrlAccessPolicy(() => false);
pdfmake.setLocalAccessPolicy((path) => path.startsWith(fontsDir));

export async function renderBook(content: BookContent): Promise<{ pdf: Buffer; pageCount: number }> {
  let pageCount = 0;
  const pdf = await pdfmake.createPdf(bookDocument(content, (pages) => (pageCount = pages))).getBuffer();
  return { pdf, pageCount };
}
