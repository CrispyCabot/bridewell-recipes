import type { BookExport } from '@br/shared';
import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

export function useExport() {
  const [job, setJob] = useState<BookExport | null>(null);

  useEffect(() => {
    if (job === null || job.status !== 'working') return;
    const timer = window.setTimeout(() => {
      void api<{ export: BookExport }>(`/books/exports/${job.id}`).then((r) => setJob(r.export)).catch(() => setJob({ ...job, status: 'failed' }));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [job]);

  const start = async (bookId: string) => {
    setJob((await api<{ export: BookExport }>(`/books/${bookId}/export`, { method: 'POST' })).export);
  };

  return { job, start, reset: () => setJob(null) };
}
