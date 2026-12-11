import { runExport } from './run.js';

export const handler = async (event: { exportId: string }) => {
  await runExport(event.exportId);
};
