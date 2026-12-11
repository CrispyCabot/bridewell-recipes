declare module 'pdfmake' {
  interface PdfKitDocument {
    on(event: 'data', listener: (chunk: Buffer) => void): void;
    on(event: 'end', listener: () => void): void;
    on(event: 'error', listener: (err: Error) => void): void;
    end(): void;
  }
  export default class PdfPrinter {
    constructor(fonts: Record<string, Record<string, Buffer>>);
    createPdfKitDocument(doc: Record<string, unknown>): PdfKitDocument;
  }
}

declare module 'pdfmake/build/vfs_fonts.js' {
  const vfs: Record<string, string>;
  export default vfs;
}
