import { Link } from 'react-router';
import { useBooks } from '../api/queries.js';
import { ErrorNote } from '../components/ErrorNote.js';
import { Loading } from '../components/Loading.js';
import { shortDate } from '../components/names.js';

export function BooksPage() {
  const books = useBooks();
  return (
    <main className="page stack">
      <div className="spread">
        <h1 style={{ margin: 0 }}>Make a book</h1>
        <Link to="/books/new" className="button">+ New book</Link>
      </div>
      <p>Pick recipes and we'll make a PDF you can print at home or at a print shop. Saved books stay here so you can print them again.</p>
      {books.isPending && <Loading />}
      <ErrorNote error={books.error} />
      <ul className="recipe-list">
        {(books.data ?? []).map((b) => (
          <li key={b.id}>
            <Link to={`/books/${b.id}`} className="recipe-card">
              <div>
                <div className="title">{b.name}</div>
                <div className="muted small">{b.recipeIds.length} recipes · made by {b.createdByName} · {shortDate(b.updatedAt)}</div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
