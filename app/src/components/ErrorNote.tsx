import { errorText } from '../api/client.js';

export function ErrorNote({ error }: { error: unknown }) {
  if (error === null || error === undefined) return null;
  return <p className="error">{errorText(error)}</p>;
}
