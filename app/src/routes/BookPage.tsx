import { BOOK_BORDER_LABELS, BOOK_BORDERS, BOOK_COLOR_PRESETS, BOOK_FONT_LABELS, BOOK_FONTS, BOOK_PREVIEW_RECIPES, BOOK_SECTION_LABELS, BOOK_SECTIONS, type Book, type BookInput, type BookSection, type BookSort, type RecipeSummary } from '@br/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import { keys, useBook, useRecipes } from '../api/queries.js';
import { BookPreview } from '../books/BookPreview.js';
import { useExport } from '../books/useExport.js';
import { ErrorNote } from '../components/ErrorNote.js';
import { Loading } from '../components/Loading.js';
import { openExternal } from '../native.js';
import { PhotoButton } from '../photos/PhotoButton.js';
import type { PhotoChoice } from '../photos/PhotoChoice.js';
import { FAMILY_NAME } from '../site.js';
import { useConfirm } from '../dialog/DialogContext.js';

type Settings = Omit<BookInput, 'coverPhoto'>;

const PRINT_SERVICE_URL = 'https://www.lulu.com/create/cookbooks';

const NEW_BOOK: Settings = {
  name: `Family cookbook ${new Date().getFullYear()}`,
  recipeIds: [],
  sort: 'person',
  sections: ['photos', 'overview', 'quickFacts', 'notes'],
  coverTitle: `The ${FAMILY_NAME} Family Cookbook`,
  coverYear: String(new Date().getFullYear()),
  tableOfContents: true,
  newPagePerRecipe: true,
  dedication: '',
  font: 'classic',
  border: 'none',
  color: BOOK_COLOR_PRESETS[0]?.hex ?? '#9a3412',
};

const sameColor = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

const SORTS: [BookSort, string][] = [['person', 'By person'], ['title', 'A to Z'], ['custom', 'My own order']];

export function BookPage() {
  const { id } = useParams();
  const bookId = id === undefined || id === 'new' ? null : id;
  const book = useBook(bookId);
  const recipes = useRecipes();
  if (recipes.isPending || (bookId !== null && book.isPending)) return <Loading />;
  if (recipes.error !== null || book.error !== null) return <main className="page"><ErrorNote error={recipes.error ?? book.error} /></main>;
  return <BookForm book={book.data?.book ?? null} canEdit={book.data?.canEdit ?? true} recipes={recipes.data} />;
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return <label className="check"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span>{label}</span></label>;
}

function BookForm({ book, canEdit, recipes }: { book: Book | null; canEdit: boolean; recipes: RecipeSummary[] }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState<Settings>(() => {
    if (book === null) return NEW_BOOK;
    const { coverPhoto: _c, id: _i, createdById: _b, createdByName: _n, updatedAt: _u, ...rest } = book;
    return rest;
  });
  const [cover, setCover] = useState<PhotoChoice | null>(book?.coverPhoto ? { key: book.coverPhoto.key, preview: book.coverPhoto.thumbUrl } : null);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const exporter = useExport();
  const confirm = useConfirm();

  const byId = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes]);
  const chosen = settings.recipeIds.filter((rid) => byId.has(rid));
  const people = useMemo(() => [...new Set(recipes.map((r) => r.from).filter((f) => f !== ''))].sort(), [recipes]);
  const update = (changes: Partial<Settings>) => {
    exporter.reset();
    setSettings((s) => ({ ...s, ...changes }));
  };
  const toggleRecipe = (rid: string, on: boolean) => update({ recipeIds: on ? [...chosen, rid] : chosen.filter((x) => x !== rid) });
  const toggleSection = (section: BookSection, on: boolean) =>
    update({ sections: on ? [...settings.sections, section] : settings.sections.filter((s) => s !== section) });
  const move = (index: number, by: number) => {
    const next = [...chosen];
    const [item] = next.splice(index, 1);
    if (item === undefined) return;
    next.splice(index + by, 0, item);
    update({ recipeIds: next });
  };
  const addPerson = (person: string) =>
    update({ recipeIds: [...chosen, ...recipes.filter((r) => r.from === person && !chosen.includes(r.id)).map((r) => r.id)] });

  async function save(): Promise<Book> {
    const body: BookInput = { ...settings, recipeIds: chosen, coverPhoto: cover?.key ?? null };
    const saved = book === null
      ? await api<{ book: Book }>('/books', { method: 'POST', body })
      : await api<{ book: Book }>(`/books/${book.id}`, { method: 'PUT', body });
    await queryClient.invalidateQueries({ queryKey: keys.books });
    return saved.book;
  }

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  const makePdf = () =>
    run(async () => {
      const saved = canEdit ? await save() : book;
      if (saved === null) return;
      if (book === null) void navigate(`/books/${saved.id}`, { replace: true });
      await exporter.start(saved.id);
    });

  const remove = () =>
    run(async () => {
      if (book === null || !(await confirm({ title: `Remove the book "${book.name}"?`, message: 'The recipes in it stay on the site.', confirmLabel: 'Remove book', danger: true }))) return;
      await api(`/books/${book.id}`, { method: 'DELETE' });
      await queryClient.invalidateQueries({ queryKey: keys.books });
      void navigate('/books', { replace: true });
    });

  const job = exporter.job;

  return (
    <main className="page stack">
      <h1>{book === null ? 'New book' : book.name}</h1>
      {!canEdit && <p className="notice">{book?.createdByName} made this book. You can print it, but only they can change it.</p>}

      <fieldset disabled={!canEdit} style={{ border: 0, padding: 0, margin: 0 }} className="stack">
        <label className="field">Book name<span className="hint">Just for finding it again later.</span><input value={settings.name} maxLength={80} onChange={(e) => update({ name: e.target.value })} /></label>

        <h2>Recipes ({chosen.length})</h2>
        <div className="row">
          <button type="button" className="button secondary small" onClick={() => update({ recipeIds: recipes.map((r) => r.id) })}>Select all</button>
          <button type="button" className="button quiet small" onClick={() => update({ recipeIds: [] })}>Clear</button>
        </div>
        {people.length > 1 && (
          <div className="chips">
            {people.map((p) => <button type="button" key={p} className="chip" onClick={() => addPerson(p)}>+ All from {p}</button>)}
          </div>
        )}
        <ul className="pick-list">
          {recipes.map((r) => (
            <li key={r.id}>
              <Toggle label={r.from === '' ? r.title : `${r.title} (${r.from})`} checked={chosen.includes(r.id)} onChange={(on) => toggleRecipe(r.id, on)} />
            </li>
          ))}
        </ul>

        <h2>Order</h2>
        <div className="chips">
          {SORTS.map(([value, label]) => (
            <button type="button" key={value} className={settings.sort === value ? 'chip on' : 'chip'} onClick={() => update({ sort: value })}>{label}</button>
          ))}
        </div>
        {settings.sort === 'custom' && (
          <ol className="pick-list">
            {chosen.map((rid, i) => (
              <li key={rid}>
                <span style={{ flex: 1, padding: '0.5rem 0' }}>{byId.get(rid)?.title}</span>
                <button type="button" className="button quiet small" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">Up</button>
                <button type="button" className="button quiet small" disabled={i === chosen.length - 1} onClick={() => move(i, 1)} aria-label="Move down">Down</button>
              </li>
            ))}
          </ol>
        )}

        <h2>What to include</h2>
        <p className="small muted">The name, ingredients and steps are always included.</p>
        {BOOK_SECTIONS.map((s) => <Toggle key={s} label={BOOK_SECTION_LABELS[s]} checked={settings.sections.includes(s)} onChange={(on) => toggleSection(s, on)} />)}
        <Toggle label="Table of contents with page numbers" checked={settings.tableOfContents} onChange={(v) => update({ tableOfContents: v })} />
        <Toggle label="Start each recipe on a new page" checked={settings.newPagePerRecipe} onChange={(v) => update({ newPagePerRecipe: v })} />

        <h2>Cover</h2>
        <label className="field">Title<input value={settings.coverTitle} maxLength={200} onChange={(e) => update({ coverTitle: e.target.value })} /></label>
        <label className="field">Year<input value={settings.coverYear} maxLength={10} onChange={(e) => update({ coverYear: e.target.value })} /></label>
        {cover === null ? (
          <PhotoButton label="Add a cover photo" onAdded={(p) => { exporter.reset(); setCover(p[0] ?? null); }} />
        ) : (
          <div className="row"><div className="thumb"><img src={cover.preview} alt="Cover" /></div><button type="button" className="button quiet small" onClick={() => { exporter.reset(); setCover(null); }}>Remove photo</button></div>
        )}
        <label className="field">Dedication<span className="hint">Optional. A page near the front, like "For Grandma, who taught us all".</span></label>
        <textarea rows={3} value={settings.dedication} onChange={(e) => update({ dedication: e.target.value })} />

        <h2>Look</h2>
        <p className="small muted">Fonts</p>
        <div className="chips">
          {BOOK_FONTS.map((f) => <button type="button" key={f} className={settings.font === f ? 'chip on' : 'chip'} onClick={() => update({ font: f })}>{BOOK_FONT_LABELS[f]}</button>)}
        </div>
        <p className="small muted">Page border</p>
        <div className="chips">
          {BOOK_BORDERS.map((b) => <button type="button" key={b} className={settings.border === b ? 'chip on' : 'chip'} onClick={() => update({ border: b })}>{BOOK_BORDER_LABELS[b]}</button>)}
        </div>
        <p className="small muted">Color</p>
        <div className="swatches">
          {BOOK_COLOR_PRESETS.map((c) => (
            <button type="button" key={c.hex} title={c.name} aria-label={c.name} aria-pressed={sameColor(settings.color, c.hex)}
              className={sameColor(settings.color, c.hex) ? 'swatch-button on' : 'swatch-button'} style={{ background: c.hex }} onClick={() => update({ color: c.hex })} />
          ))}
          <label className="color-picker small">
            <input type="color" value={settings.color} onChange={(e) => update({ color: e.target.value })} />
            Any color
          </label>
        </div>

        <h2>Preview</h2>
        <p className="small muted">The real pages, made the same way as the PDF. It shows the first {BOOK_PREVIEW_RECIPES} recipes and updates as you change things.</p>
        <BookPreview input={{ ...settings, recipeIds: chosen, coverPhoto: cover?.key ?? null }} />
      </fieldset>

      <ErrorNote error={error} />
      <div className="card stack">
        {job === null && (
          <div className="row">
            <button type="button" className="button" disabled={busy || chosen.length === 0} onClick={() => void makePdf()}>
              {busy ? 'Starting...' : 'Make the PDF'}
            </button>
            {canEdit && <button type="button" className="button quiet" disabled={busy} onClick={() => void run(async () => { const saved = await save(); if (book === null) void navigate(`/books/${saved.id}`, { replace: true }); })}>Save without printing</button>}
          </div>
        )}
        {job?.status === 'working' && <p>Making your book. A few recipes take a few seconds; a big book with photos can take a minute.</p>}
        {job?.status === 'failed' && <p className="error">The book could not be made. Please try again.</p>}
        {job?.status === 'done' && job.url !== null && (
          <>
            <p><strong>Your book is ready</strong>{job.pageCount !== null && ` (${job.pageCount} pages, Letter size)`}.</p>
            <button type="button" className="button" onClick={() => void openExternal(job.url ?? '')}>Open the PDF</button>
            <p className="small muted">
              To get it printed and bound as a real book, upload the PDF to <a href={PRINT_SERVICE_URL} onClick={(e) => { e.preventDefault(); void openExternal(PRINT_SERVICE_URL); }}>Lulu's cookbook printing</a>.
              Pick US Letter (8.5 x 11 in), coil bound so it lies flat or hardcover, and design the outside cover on their site.
            </p>
          </>
        )}
        {job !== null && job.status !== 'working' && <button type="button" className="button quiet" onClick={exporter.reset}>Make it again</button>}
      </div>
      {book !== null && canEdit && <button type="button" className="button danger" onClick={() => void remove()}>Remove this book</button>}
    </main>
  );
}
