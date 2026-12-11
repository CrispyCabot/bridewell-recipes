import { listBlocks, richBlocks, type RichBlock, type RichRun } from '@br/shared';
import { Fragment } from 'react';

const URL_PATTERN = /(https?:\/\/[^\s]+)/g;

function Linked({ text }: { text: string }) {
  return (
    <>
      {text.split(URL_PATTERN).map((part, i) =>
        /^https?:\/\//.test(part) ? (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer">{part}</a>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

function Runs({ runs }: { runs: RichRun[] }) {
  return <>{runs.map((r, i) => (r.bold ? <strong key={i}><Linked text={r.text} /></strong> : <Linked key={i} text={r.text} />))}</>;
}

function Blocks({ blocks }: { blocks: RichBlock[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        if (b.type === 'heading') return <p key={i} className="sub"><Runs runs={b.lines[0] ?? []} /></p>;
        if (b.type === 'bullets') return <ul key={i}>{b.lines.map((l, j) => <li key={j}><Runs runs={l} /></li>)}</ul>;
        if (b.type === 'numbers') return <ol key={i}>{b.lines.map((l, j) => <li key={j}><Runs runs={l} /></li>)}</ol>;
        return <p key={i}>{b.lines.map((l, j) => <Fragment key={j}>{j > 0 && <br />}<Runs runs={l} /></Fragment>)}</p>;
      })}
    </>
  );
}

export const RichText = ({ text }: { text: string }) => <Blocks blocks={richBlocks(text)} />;
export const ListText = ({ text, numbered }: { text: string; numbered: boolean }) => <Blocks blocks={listBlocks(text, numbered ? 'numbers' : 'bullets')} />;
