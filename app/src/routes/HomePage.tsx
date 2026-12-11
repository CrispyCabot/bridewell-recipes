import { RECIPE_TYPES, recipeSearchText } from '@br/shared';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useRecipes } from '../api/queries.js';
import { useMe } from '../auth/AuthContext.js';
import { ErrorNote } from '../components/ErrorNote.js';
import { Loading } from '../components/Loading.js';

export function HomePage() {
  const me = useMe();
  const recipes = useRecipes();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const from = params.get('from');
  const type = params.get('type');

  const froms = useMemo(() => [...new Set((recipes.data ?? []).map((r) => r.from).filter((f) => f !== ''))].sort(), [recipes.data]);
  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter((w) => w !== '');
    return (recipes.data ?? []).filter(
      (r) =>
        (from === null || r.from === from) &&
        (type === null || r.type === type) &&
        words.every((w) => recipeSearchText([r.title, r.from, r.type, r.overview, r.ingredients, r.createdByName]).includes(w)),
    );
  }, [recipes.data, query, from, type]);
  const types = useMemo(() => RECIPE_TYPES.filter((t) => (recipes.data ?? []).some((r) => r.type === t)), [recipes.data]);

  const pick = (key: 'from' | 'type', value: string | null) => {
    const next = new URLSearchParams(params);
    if (value === null) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  return (
    <main className="page stack">
      {params.get('welcome') === '1' && (
        <div className="notice">
          <p><strong>Welcome, {me.name}!</strong> You're signed in on this device and will stay signed in.</p>
          <p className="small">Find a recipe below, add one of yours with "Add a recipe", and leave a comment or tap "I made this" on any recipe.</p>
        </div>
      )}
      <div className="spread">
        <h1 style={{ margin: 0 }}>Recipes</h1>
        <Link to="/recipes/new" className="button">+ Add a recipe</Link>
      </div>
      <input type="search" className="search" placeholder="Search recipes or ingredients" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search recipes" />
      {types.length > 1 && (
        <div>
          <p className="small muted" style={{ marginBottom: '0.4rem' }}>Type</p>
          <div className="chips">
            <button type="button" className={type === null ? 'chip on' : 'chip'} onClick={() => pick('type', null)}>All</button>
            {types.map((t) => (
              <button type="button" key={t} className={type === t ? 'chip on' : 'chip'} onClick={() => pick('type', t)}>{t}</button>
            ))}
          </div>
        </div>
      )}
      {froms.length > 1 && (
        <div>
          <p className="small muted" style={{ marginBottom: '0.4rem' }}>Whose recipe</p>
          <div className="chips">
            <button type="button" className={from === null ? 'chip on' : 'chip'} onClick={() => pick('from', null)}>Everyone</button>
            {froms.map((f) => (
              <button type="button" key={f} className={from === f ? 'chip on' : 'chip'} onClick={() => pick('from', f)}>{f}</button>
            ))}
          </div>
        </div>
      )}
      {recipes.isPending && <Loading />}
      <ErrorNote error={recipes.error} />
      {recipes.data !== undefined && recipes.data.length === 0 && (
        <div className="card"><p>No recipes yet. Be the first to add one!</p></div>
      )}
      {recipes.data !== undefined && recipes.data.length > 0 && shown.length === 0 && <p className="muted">Nothing matches that search.</p>}
      <ul className="recipe-list">
        {shown.map((r) => (
          <li key={r.id}>
            <Link to={`/recipes/${r.id}`} className="recipe-card">
              {r.mainPhoto === null ? <div className="placeholder" /> : <img src={r.mainPhoto.thumbUrl} alt="" loading="lazy" />}
              <div>
                <div className="title">{r.title}</div>
                {r.from !== '' && <div className="muted small">From {r.from}</div>}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
