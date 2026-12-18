import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { MAX_COMMENT_LENGTH, MAX_SECTION_LENGTH, MAX_SHORT_TEXT_LENGTH, MAX_TITLE_LENGTH, RECIPE_TYPES, type Recipe, type RecipeDetail, type RecipeSummary } from '@br/shared';
import { z } from 'zod';
import { env } from '../env.js';

export type ApiCaller = (path: string, init?: { method?: string; body?: unknown }) => Promise<Response>;

class ToolError extends Error {}

async function call<T>(api: ApiCaller, path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await api(path, init);
  if (res.status === 204) return undefined as T;
  const payload = (await res.json().catch(() => ({}))) as { error?: { code?: string; message?: string } };
  if (!res.ok) {
    if (res.status === 404) throw new ToolError('Not found. search_recipes lists the recipe ids.');
    if (payload.error?.code === 'validation_error') throw new ToolError('Those values were rejected as invalid.');
    throw new ToolError(payload.error?.message ?? `Request failed with status ${res.status}`);
  }
  return payload as T;
}

const ok = (value: unknown): CallToolResult => ({ content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] });

function fail(err: unknown): CallToolResult {
  if (!(err instanceof ToolError)) console.error('mcp tool error', err);
  const message = err instanceof ToolError ? err.message : 'Something went wrong talking to the family recipe site.';
  return { isError: true, content: [{ type: 'text', text: message }] };
}

const run = (fn: () => Promise<unknown>) => fn().then(ok, fail);

const longText = (description: string) => z.string().max(MAX_SECTION_LENGTH).optional().describe(description);
const shortText = (description: string) => z.string().max(MAX_SHORT_TEXT_LENGTH).optional().describe(description);

const recipeFields = {
  from: shortText('Whose recipe it is, like "Grandma" or "Aunt Sandy". Defaults to the person adding it.'),
  overview: longText('A short introduction or story about the recipe.'),
  type: z.enum(RECIPE_TYPES).optional().describe('What kind of dish it is.'),
  serves: shortText('How many it serves, like "8".'),
  prepTime: shortText('Hands-on prep time, like "20 minutes".'),
  cookTime: shortText('Time cooking with little attention (oven, stove, crock pot), like "6 hours on low".'),
  ingredients: longText('One ingredient per line. A line ending in a colon, like "For the frosting:", is a sub-heading.'),
  steps: longText('One step per line, without numbers; the site numbers them.'),
  equipment: longText('Optional tools and equipment, like pots, pans or a crock pot, one per line.'),
  notes: longText('Notes and tips. **bold** and lines starting with "- " work.'),
};

function editable(recipe: Recipe) {
  return {
    title: recipe.title,
    from: recipe.from,
    overview: recipe.overview,
    type: recipe.type,
    serves: recipe.serves,
    prepTime: recipe.prepTime,
    cookTime: recipe.cookTime,
    ingredients: recipe.ingredients,
    steps: recipe.steps,
    equipment: recipe.equipment,
    notes: recipe.notes,
    mainPhoto: recipe.mainPhoto?.key ?? null,
    extraPhotos: recipe.extraPhotos.map((p) => p.key),
  };
}

const defined = (values: Record<string, unknown>) => Object.fromEntries(Object.entries(values).filter(([, v]) => v !== undefined));

export function createMcpServer(api: ApiCaller): McpServer {
  const server = new McpServer(
    { name: env.siteId(), version: '1.0.0' },
    {
      instructions:
        `The ${env.familyName()} family recipe collection. ` +
        'Each recipe has a title, who it is from, ingredients (one per line), ' +
        'steps (one per line) and optional notes. Family members comment on recipes and mark that they made them. ' +
        'Anyone can add recipes; only the person who added a recipe, or an admin, can change it. Photos and printed books are made on the website.',
    },
  );

  server.registerTool(
    'search_recipes',
    {
      title: 'Search recipes',
      description: 'Finds family recipes by words in the title, ingredients, notes or whose recipe it is. Leave query empty to list them all.',
      inputSchema: {
        query: z.string().max(200).optional().describe('Words to look for, like "lemon bars" or "Grandma".'),
        from: z.string().max(MAX_SHORT_TEXT_LENGTH).optional().describe('Only recipes from this person, exactly as shown in "from".'),
      },
      annotations: { readOnlyHint: true },
    },
    ({ query, from }) =>
      run(async () => {
        const q = new URLSearchParams(defined({ q: query, from }) as Record<string, string>);
        const { recipes } = await call<{ recipes: RecipeSummary[] }>(api, `/recipes?${q.toString()}`);
        return recipes.map((r) => ({ id: r.id, title: r.title, from: r.from, addedBy: r.createdByName }));
      }),
  );

  server.registerTool(
    'get_recipe',
    {
      title: 'Get a recipe',
      description: 'Shows one recipe in full with its comments and who has made it.',
      inputSchema: { recipeId: z.string().uuid().describe('Recipe id from search_recipes.') },
      annotations: { readOnlyHint: true },
    },
    ({ recipeId }) =>
      run(async () => {
        const detail = await call<RecipeDetail>(api, `/recipes/${recipeId}`);
        return {
          ...detail.recipe,
          madeBy: detail.madeBy,
          canEdit: detail.canEdit,
          comments: detail.comments.map((c) => ({ id: c.id, by: c.authorName, kind: c.kind, text: c.text, replyTo: c.parentId, at: c.createdAt, editedAt: c.editedAt, yours: c.canEdit })),
        };
      }),
  );

  server.registerTool(
    'add_recipe',
    {
      title: 'Add a recipe',
      description: 'Adds a new recipe to the family collection. The family gets the usual emails about it.',
      inputSchema: { title: z.string().min(1).max(MAX_TITLE_LENGTH).describe('Recipe name.'), ...recipeFields },
    },
    (input) => run(async () => (await call<{ recipe: Recipe }>(api, '/recipes', { method: 'POST', body: defined(input) })).recipe),
  );

  server.registerTool(
    'update_recipe',
    {
      title: 'Update a recipe',
      description: 'Changes parts of a recipe you added or own (admins can change any). Leave out what should stay the same.',
      inputSchema: {
        recipeId: z.string().uuid().describe('Recipe id from search_recipes.'),
        title: z.string().min(1).max(MAX_TITLE_LENGTH).optional().describe('New recipe name.'),
        ...recipeFields,
      },
    },
    ({ recipeId, ...changes }) =>
      run(async () => {
        const { recipe } = await call<RecipeDetail>(api, `/recipes/${recipeId}`);
        const body = { ...editable(recipe), ...defined(changes) };
        return (await call<{ recipe: Recipe }>(api, `/recipes/${recipeId}`, { method: 'PUT', body })).recipe;
      }),
  );

  server.registerTool(
    'add_comment',
    {
      title: 'Comment on a recipe',
      description: 'Adds a comment to a recipe, or marks that you made it. The recipe owner gets the usual email.',
      inputSchema: {
        recipeId: z.string().uuid().describe('Recipe id from search_recipes.'),
        text: z.string().max(MAX_COMMENT_LENGTH).optional().describe('What to say. Optional when madeIt is true.'),
        madeIt: z.boolean().optional().describe('True to mark "I made this".'),
        replyTo: z.string().uuid().optional().describe('Comment id to reply to, from get_recipe.'),
      },
    },
    ({ recipeId, text, madeIt, replyTo }) =>
      run(async () =>
        call(api, `/recipes/${recipeId}/comments`, {
          method: 'POST',
          body: { kind: madeIt === true ? 'made' : 'comment', text: text ?? '', parentId: replyTo ?? null },
        }),
      ),
  );

  server.registerTool(
    'edit_comment',
    {
      title: 'Edit a comment',
      description: 'Changes the text of one of your own comments on a recipe. Nobody is emailed.',
      inputSchema: {
        recipeId: z.string().uuid().describe('Recipe id from search_recipes.'),
        commentId: z.string().uuid().describe('Id of your comment, from get_recipe (yours is true).'),
        text: z.string().max(MAX_COMMENT_LENGTH).describe('The new text. Can be empty only for an "I made this" note.'),
      },
    },
    ({ recipeId, commentId, text }) =>
      run(async () => call(api, `/recipes/${recipeId}/comments/${commentId}`, { method: 'PATCH', body: { text } })),
  );

  return server;
}
