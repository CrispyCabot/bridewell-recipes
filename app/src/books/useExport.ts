import type { BookExport } from '@br/shared';
import { useEffect, useRef, useState } from 'react';
import { api } from '../api/client.js';

const GIVE_UP_AFTER_MS = 6 * 60 * 1000;

export function useExport() {
  const [job, setJob] = useState<BookExport | null>(null);
  const startedAt = useRef(0);

  useEffect(() => {
    if (job === null || job.status !== 'working') return;
    const timer = window.setTimeout(() => {
      if (Date.now() - startedAt.current > GIVE_UP_AFTER_MS) {
        setJob({ ...job, status: 'failed' });
        return;
      }
      void api<{ export: BookExport }>(`/books/exports/${job.id}`).then((r) => setJob(r.export)).catch(() => setJob({ ...job, status: 'failed' }));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [job]);

  const start = async (bookId: string) => {
    startedAt.current = Date.now();
    setJob((await api<{ export: BookExport }>(`/books/${bookId}/export`, { method: 'POST' })).export);
  };

  return { job, start, reset: () => setJob(null) };
}
