import { useRef } from 'react';

export function FormattedTextArea({ value, onChange, rows = 5, placeholder }: { value: string; onChange: (v: string) => void; rows?: number; placeholder?: string }) {
  const ref = useRef<HTMLTextAreaElement>(null);

  function wrapBold() {
    const el = ref.current;
    if (el === null) return;
    const { selectionStart: start, selectionEnd: end } = el;
    const chosen = value.slice(start, end) || 'bold words';
    onChange(`${value.slice(0, start)}**${chosen}**${value.slice(end)}`);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + 2, start + 2 + chosen.length);
    });
  }

  function prefixLines(prefix: (n: number) => string) {
    const el = ref.current;
    if (el === null) return;
    const lineStart = value.lastIndexOf('\n', el.selectionStart - 1) + 1;
    const end = el.selectionEnd;
    const chosen = value.slice(lineStart, end);
    const lines = chosen === '' ? [''] : chosen.split('\n');
    const replaced = lines.map((l, i) => prefix(i + 1) + l.replace(/^([-*•]|\d+[.)])\s+/, '')).join('\n');
    onChange(value.slice(0, lineStart) + replaced + value.slice(end));
    requestAnimationFrame(() => el.focus());
  }

  return (
    <div>
      <div className="toolbar" aria-label="Formatting">
        <button type="button" onClick={wrapBold} title="Bold"><strong>B</strong></button>
        <button type="button" onClick={() => prefixLines(() => '- ')} title="Bullets">• List</button>
        <button type="button" onClick={() => prefixLines((n) => `${n}. `)} title="Numbers">1. List</button>
      </div>
      <textarea ref={ref} rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
