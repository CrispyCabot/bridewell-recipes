import PdfPrinter from 'pdfmake';
import vfs from 'pdfmake/build/vfs_fonts.js';
import type { BookContent } from './BookContent.js';
import { bookDocument } from './document.js';

const font = (file: string) => Buffer.from(vfs[file] ?? '', 'base64');

const printer = new PdfPrinter({
  Roboto: {
    normal: font('Roboto-Regular.ttf'),
    bold: font('Roboto-Medium.ttf'),
    italics: font('Roboto-Italic.ttf'),
    bolditalics: font('Roboto-MediumItalic.ttf'),
  },
});

export async function renderBook(content: BookContent): Promise<{ pdf: Buffer; pageCount: number }> {
  let pageCount = 0;
  const doc = printer.createPdfKitDocument(bookDocument(content, (pages) => (pageCount = pages)));
  const pdf = await new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    doc.end();
  });
  return { pdf, pageCount };
}
