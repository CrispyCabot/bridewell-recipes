import type { CommentKind, ReactionCount } from '@br/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import { keys, useRecipe } from '../api/queries.js';
import { CommentForm } from '../components/CommentForm.js';
import { Comments } from '../components/Comments.js';
import { ErrorNote } from '../components/ErrorNote.js';
import { Loading } from '../components/Loading.js';
import { nameList, shortDate } from '../components/names.js';
import { Reactions } from '../components/Reactions.js';
import { ListText, RichText } from '../components/RichText.js';
import { useKeepAwake } from '../components/useKeepAwake.js';
import { useConfirm } from '../dialog/DialogContext.js';

export function RecipePage() {
  const { id = '' } = useParams();
  const detail = useRecipe(id);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [making, setMaking] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);
  const confirm = useConfirm();
  useKeepAwake();

  const refresh = () => queryClient.invalidateQueries({ queryKey: keys.recipe(id) });

  const addComment = async (input: { kind: CommentKind; text: string; photo: string | null; parentId?: string }) => {
    await api(`/recipes/${id}/comments`, { method: 'POST', body: { ...input, parentId: input.parentId ?? null } });
    await refresh();
  };

  const react = useMutation({
    mutationFn: (v: { target: string; kind: ReactionCount['kind']; on: boolean }) => api(`/recipes/${id}/reactions`, { method: 'PUT', body: v }),
    onSettled: refresh,
    onError: setActionError,
  });

  const removeComment = useMutation({
    mutationFn: (commentId: string) => api(`/recipes/${id}/comments/${commentId}`, { method: 'DELETE' }),
    onSettled: refresh,
    onError: setActionError,
  });

  const removeRecipe = useMutation({
    mutationFn: () => api(`/recipes/${id}`, { method: 'DELETE' }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: keys.recipes });
      void navigate('/', { replace: true });
    },
    onError: setActionError,
  });

  if (detail.isPending) return <Loading />;
  if (detail.error !== null) return <main className="page"><ErrorNote error={detail.error} /><Link to="/">Back to recipes</Link></main>;

  const { recipe, comments, reactions, madeBy, canEdit } = detail.data;
  const facts = [
    ['Type', recipe.type],
    ['Serves', recipe.serves],
    ['Prep', recipe.prepTime],
    ['Cook', recipe.cookTime],
  ].filter(([, v]) => v !== '');

  return (
    <main className="page">
      <article className="recipe-body">
        <div className="spread">
          <h1>{recipe.title}</h1>
          {canEdit && <Link to={`/recipes/${recipe.id}/edit`} className="button secondary no-print">Edit recipe</Link>}
        </div>
        {recipe.from !== '' && <p className="muted">From {recipe.from}</p>}
        {recipe.mainPhoto !== null && <img className="hero" src={recipe.mainPhoto.url} alt={recipe.title} />}
        {recipe.overview.trim() !== '' && <RichText text={recipe.overview} />}
        {facts.length > 0 && <div className="facts">{facts.map(([k, v]) => <span key={k}>{k}: {v}</span>)}</div>}

        {recipe.equipment.trim() !== '' && (<><h2>Tools and equipment</h2><RichText text={recipe.equipment} /></>)}
        {recipe.ingredients.trim() !== '' && (<><h2>Ingredients</h2><ListText text={recipe.ingredients} numbered={false} /></>)}
        {recipe.steps.trim() !== '' && (<><h2>Steps</h2><ListText text={recipe.steps} numbered /></>)}
        {recipe.notes.trim() !== '' && (<><h2>Notes and tips</h2><RichText text={recipe.notes} /></>)}
        {recipe.extraPhotos.length > 0 && (
          <>
            <h2>More photos</h2>
            <div className="photo-grid">
              {recipe.extraPhotos.map((p) => (
                <a key={p.key} href={p.url} target="_blank" rel="noopener noreferrer"><img src={p.thumbUrl} alt="" loading="lazy" /></a>
              ))}
            </div>
          </>
        )}
      </article>

      <p className="small muted" style={{ marginTop: '1.5rem' }}>
        Added by {recipe.createdByName}{recipe.ownerName !== null && recipe.ownerName !== recipe.createdByName ? ` for ${recipe.ownerName}` : ''}. Last changed by {recipe.updatedByName} on {shortDate(recipe.updatedAt)}.
      </p>

      <div className="stack no-print" style={{ marginTop: '1rem' }}>
        <Reactions counts={reactions} onToggle={(kind, on) => react.mutate({ target: 'recipe', kind, on })} />
        {madeBy.length > 0 && <p className="made">Made by {nameList(madeBy)}</p>}
        <ErrorNote error={actionError} />
        {making ? (
          <CommentForm
            kind="made"
            placeholder="How did it turn out? (optional)"
            submitLabel="Save"
            onCancel={() => setMaking(false)}
            onSubmit={async (input) => {
              await addComment(input);
              setMaking(false);
            }}
          />
        ) : (
          <button type="button" className="button secondary" onClick={() => setMaking(true)}>I made this</button>
        )}
        {canEdit && (
          <div className="row">
            <button
              type="button"
              className="button danger"
              disabled={removeRecipe.isPending}
              onClick={() => void confirm({ title: `Remove ${recipe.title}?`, message: "It's removed for everyone, with its comments and photos. This can't be undone.", confirmLabel: 'Remove recipe', danger: true }).then((ok) => ok && removeRecipe.mutate())}
            >
              Remove recipe
            </button>
          </div>
        )}

        <h2>Comments</h2>
        <Comments
          comments={comments}
          handlers={{
            reply: (parentId, input) => addComment({ ...input, parentId }),
            remove: (commentId) => removeComment.mutate(commentId),
            edit: async (commentId, text) => {
              await api(`/recipes/${id}/comments/${commentId}`, { method: 'PATCH', body: { text } });
              await refresh();
            },
            react: (target, kind, on) => react.mutate({ target, kind, on }),
          }}
        />
        <CommentForm kind="comment" placeholder="Leave a comment for the family" submitLabel="Post comment" onSubmit={addComment} />
      </div>
    </main>
  );
}
