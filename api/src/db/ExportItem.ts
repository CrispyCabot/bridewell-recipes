export interface ExportItem {
  id: string;
  bookId: string;
  requestedById: string;
  status: 'working' | 'done' | 'failed';
  pdfKey: string | null;
  pageCount: number | null;
  ttl: number;
}
