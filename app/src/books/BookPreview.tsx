import type { BookInput } from '@br/shared';
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useRef, useState } from 'react';
import { apiBytes } from '../api/client.js';

const DEBOUNCE_MS = 600;
const PREVIEW_WIDTH_PX = 340;

export function BookPreview({ input }: { input: Omit<BookInput, 'name'> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef(0);
  const taskRef = useRef<PDFDocumentLoadingTask | null>(null);
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const body = JSON.stringify(input);

  useEffect(() => {
    const request = ++latest.current;
    setLoading(true);
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const [bytes, { getDocument }] = await Promise.all([apiBytes('/books/preview', JSON.parse(body)), import('./pdfjs.js')]);
          const task = getDocument({ data: new Uint8Array(bytes) });
          const next = await task.promise;
          if (request !== latest.current) return void task.destroy();
          const old = taskRef.current;
          taskRef.current = task;
          setDoc(next);
          void old?.destroy();
          setPage((p) => Math.min(p, next.numPages));
          setFailed(false);
        } catch {
          if (request === latest.current) setFailed(true);
        } finally {
          if (request === latest.current) setLoading(false);
        }
      })();
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [body]);

  useEffect(() => () => void taskRef.current?.destroy(), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (doc === null || canvas === null) return;
    let task: { cancel: () => void } | null = null;
    void (async () => {
      const pdfPage = await doc.getPage(page);
      const base = pdfPage.getViewport({ scale: 1 });
      const viewport = pdfPage.getViewport({ scale: (PREVIEW_WIDTH_PX / base.width) * window.devicePixelRatio });
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const render = pdfPage.render({ canvas, viewport });
      task = render;
      await render.promise.catch(() => undefined);
    })();
    return () => task?.cancel();
  }, [doc, page]);

  const pages = doc?.numPages ?? 0;
  return (
    <div className="stack book-preview-wrap">
      <div className={loading ? 'book-preview updating' : 'book-preview'}>
        <canvas ref={canvasRef} aria-label={`Preview of page ${page}`} />
        {doc === null && !failed && <p className="book-preview-note">Making the preview...</p>}
      </div>
      {failed && <p className="small error">The preview could not be made. Your book will still print.</p>}
      {pages > 0 && (
        <div className="row book-preview-pager">
          <button type="button" className="button quiet small" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous page</button>
          <span className="small muted">Page {page} of {pages}</span>
          <button type="button" className="button quiet small" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next page</button>
        </div>
      )}
    </div>
  );
}
