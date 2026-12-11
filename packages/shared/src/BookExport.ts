export interface BookExport {
  id: string;
  status: 'working' | 'done' | 'failed';
  url: string | null;
  pageCount: number | null;
}
