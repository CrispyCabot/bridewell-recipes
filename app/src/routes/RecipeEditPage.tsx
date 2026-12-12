import { MAX_EXTRA_PHOTOS, RECIPE_TYPES, parseRecipeText, type Invite, type Member, type Recipe, type RecipeInput } from '@br/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import { keys, useRecipe } from '../api/queries.js';
import { useMe } from '../auth/AuthContext.js';
import { ErrorNote } from '../components/ErrorNote.js';
import { FormattedTextArea } from '../components/FormattedTextArea.js';
import { Loading } from '../components/Loading.js';
import { PhotoButton } from '../photos/PhotoButton.js';
import type { PhotoChoice } from '../photos/PhotoChoice.js';
import type { OwnerChoice } from '../recipes/OwnerChoice.js';
import { NEW_OWNER, OwnerPicker } from '../recipes/OwnerPicker.js';
import { InviteCard } from './FamilyPage.js';

type Draft = Omit<RecipeInput, 'mainPhoto' | 'extraPhotos' | 'ownerId'>;

const EMPTY: Draft = { title: '', from: '', overview: '', type: '', serves: '', prepTime: '', cookTime: '', ingredients: '', steps: '', equipment: '', notes: '' };

function draftOf(recipe: Recipe): Draft {
  const { title, from, overview, type, serves, prepTime, cookTime, ingredients, steps, equipment, notes } = recipe;
  return { title, from, overview, type, serves, prepTime, cookTime, ingredients, steps, equipment, notes };
}

function PastePanel({ onParsed }: { onParsed: (d: Partial<Draft>) => void }) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  if (!open) return <button type="button" className="button secondary wide" onClick={() => setOpen(true)}>Paste a whole recipe</button>;
  return (
    <div className="card stack">
      <p>Paste the whole recipe here. We'll split it into the parts below, and you can fix anything after.</p>
      <textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row">
        <button
          type="button"
          className="button"
          disabled={text.trim() === ''}
          onClick={() => {
            const parsed = parseRecipeText(text);
            onParsed(Object.fromEntries(Object.entries(parsed).filter(([, v]) => v !== '')));
            setOpen(false);
            setText('');
          }}
        >
          Fill in the parts
        </button>
        <button type="button" className="button quiet" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </div>
  );
}

export function RecipeEditPage() {
  const { id } = useParams();
  const existing = useRecipe(id ?? '');
  return id === undefined ? <RecipeForm recipe={null} /> : existing.isPending ? <Loading /> : existing.error !== null ? <main className="page"><ErrorNote error={existing.error} /></main> : <RecipeForm recipe={existing.data.recipe} />;
}

function RecipeForm({ recipe }: { recipe: Recipe | null }) {
  const me = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<Draft>(recipe === null ? { ...EMPTY, from: me.name } : draftOf(recipe));
  const [mainPhoto, setMainPhoto] = useState<PhotoChoice | null>(recipe?.mainPhoto === null || recipe === null ? null : { key: recipe.mainPhoto.key, preview: recipe.mainPhoto.thumbUrl });
  const [extras, setExtras] = useState<PhotoChoice[]>(recipe?.extraPhotos.map((p) => ({ key: p.key, preview: p.thumbUrl })) ?? []);
  const [owner, setOwner] = useState<OwnerChoice>({ id: recipe?.ownerId ?? null, name: '', email: '' });
  const [invited, setInvited] = useState<{ name: string; invite: Invite; recipeId: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => window.scrollTo(0, 0), []);

  const set = (field: keyof Draft) => (value: string) => setDraft((d) => ({ ...d, [field]: value }));
  const text = (field: keyof Draft) => ({ value: draft[field], onChange: (e: { target: { value: string } }) => set(field)(e.target.value) });

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const added = owner.id === NEW_OWNER
        ? await api<{ member: Member; invite: Invite }>('/members', { method: 'POST', body: { name: owner.name, email: owner.email, sendEmail: false } })
        : null;
      if (added !== null) {
        await queryClient.invalidateQueries({ queryKey: keys.members });
        setOwner({ id: added.member.id, name: '', email: '' });
      }
      const ownerId = added?.member.id ?? owner.id;
      const body: RecipeInput = { ...draft, mainPhoto: mainPhoto?.key ?? null, extraPhotos: extras.map((p) => p.key), ownerId };
      const saved = recipe === null
        ? await api<{ recipe: Recipe }>('/recipes', { method: 'POST', body })
        : await api<{ recipe: Recipe }>(`/recipes/${recipe.id}`, { method: 'PUT', body });
      await queryClient.invalidateQueries({ queryKey: keys.recipes });
      await queryClient.invalidateQueries({ queryKey: keys.recipe(saved.recipe.id) });
      if (added !== null) {
        setInvited({ name: added.member.name, invite: added.invite, recipeId: saved.recipe.id });
        window.scrollTo(0, 0);
        return;
      }
      void navigate(`/recipes/${saved.recipe.id}`, { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  }

  if (invited !== null) {
    return (
      <main className="page stack">
        <p className="notice no-print">Saved. {invited.name} can edit it once they join with this link.</p>
        <InviteCard name={invited.name} invite={invited.invite} onClose={() => void navigate(`/recipes/${invited.recipeId}`, { replace: true })} />
      </main>
    );
  }

  return (
    <main className="page">
      <form className="stack" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <h1>{recipe === null ? 'Add a recipe' : `Edit ${recipe.title}`}</h1>
        {recipe === null && <PastePanel onParsed={(parsed) => setDraft((d) => ({ ...d, ...parsed }))} />}

        <label className="field">Recipe name<input required maxLength={200} {...text('title')} /></label>
        <label className="field">
          Whose recipe is it?
          <span className="hint">Like "Grandma" or "Aunt Sandy". Leave it as your name if it's yours.</span>
          <input maxLength={100} {...text('from')} />
        </label>
        {(recipe === null || recipe.createdById === me.id || me.role === 'admin') && <OwnerPicker value={owner} onChange={setOwner} />}

        <div className="field">
          <strong>Photo</strong>
          {mainPhoto === null ? (
            <PhotoButton label="Add a photo" onAdded={(p) => setMainPhoto(p[0] ?? null)} />
          ) : (
            <div className="row"><div className="thumb"><img src={mainPhoto.preview} alt="Main" /></div><button type="button" className="button quiet small" onClick={() => setMainPhoto(null)}>Remove photo</button></div>
          )}
        </div>

        <label className="field">
          About this recipe
          <span className="hint">A short story or description. Optional.</span>
        </label>
        <FormattedTextArea value={draft.overview} onChange={set('overview')} rows={3} />

        <div className="row" style={{ alignItems: 'end' }}>
          <label className="field" style={{ flex: '1 1 8rem' }}>
            Type
            <select value={draft.type} onChange={(e) => set('type')(e.target.value)}>
              <option value="">Choose one</option>
              {RECIPE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <label className="field" style={{ flex: '1 1 8rem' }}>Serves<input maxLength={100} {...text('serves')} /></label>
          <label className="field" style={{ flex: '1 1 8rem' }}>Prep time<span className="hint">Hands-on time: chopping, mixing</span><input maxLength={100} placeholder="20 minutes" {...text('prepTime')} /></label>
          <label className="field" style={{ flex: '1 1 8rem' }}>Cook time<span className="hint">Time in the oven, on the stove or in the crock pot</span><input maxLength={100} placeholder="6 hours on low" {...text('cookTime')} /></label>
        </div>

        <label className="field">
          Tools and equipment
          <span className="hint">Optional. Pots, pans, a crock pot, a stand mixer. Paste a link to show which one you mean.</span>
        </label>
        <FormattedTextArea value={draft.equipment} onChange={set('equipment')} rows={2} />
        <label className="field">
          Ingredients
          <span className="hint">One per line. A line ending in ":" like "For the frosting:" becomes a little heading.</span>
          <textarea rows={8} {...text('ingredients')} />
        </label>
        <label className="field">
          Steps
          <span className="hint">One step per line. They get numbered for you.</span>
          <textarea rows={8} {...text('steps')} />
        </label>
        <label className="field">Notes and tips<span className="hint">Optional.</span></label>
        <FormattedTextArea value={draft.notes} onChange={set('notes')} rows={4} />

        <div className="field">
          <strong>More photos</strong>
          <span className="hint muted small" style={{ display: 'block' }}>Optional. These show smaller, below the recipe.</span>
          <div className="thumbs">
            {extras.map((p) => (
              <div key={p.key} className="thumb">
                <img src={p.preview} alt="" />
                <button type="button" className="button quiet small" onClick={() => setExtras((list) => list.filter((x) => x.key !== p.key))}>Remove</button>
              </div>
            ))}
          </div>
          {extras.length < MAX_EXTRA_PHOTOS && <PhotoButton label="Add more photos" multiple onAdded={(p) => setExtras((list) => [...list, ...p].slice(0, MAX_EXTRA_PHOTOS))} />}
        </div>

        <ErrorNote error={error} />
        <div className="row">
          <button className="button" disabled={busy || draft.title.trim() === ''}>{busy ? 'Saving...' : 'Save recipe'}</button>
          <Link to={recipe === null ? '/' : `/recipes/${recipe.id}`} className="button quiet">Cancel</Link>
        </div>
      </form>
    </main>
  );
}
