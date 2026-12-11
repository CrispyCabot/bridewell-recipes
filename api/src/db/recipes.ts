import { DeleteCommand, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import type { RecipeInput } from '@br/shared';
import { newId, nowIso } from '../crypto.js';
import { db, queryPartition, table } from './client.js';
import { keys } from './keys.js';
import type { RecipeItem } from './RecipeItem.js';

function strip(item: Record<string, unknown>): RecipeItem {
  const { PK: _pk, SK: _sk, ...rest } = item;
  return rest as unknown as RecipeItem;
}

export async function listRecipes(): Promise<RecipeItem[]> {
  const items = await queryPartition<Record<string, unknown>>('RECIPES', 'RECIPE#');
  return items.map(strip);
}

export async function getRecipe(id: string): Promise<RecipeItem | null> {
  const res = await db.send(new GetCommand({ TableName: table(), Key: keys.recipe(id) }));
  return res.Item === undefined ? null : strip(res.Item);
}

export async function createRecipe(input: RecipeInput, author: { id: string; name: string }, sample = false): Promise<RecipeItem> {
  const now = nowIso();
  const item: RecipeItem = {
    ...input,
    from: input.from === '' ? author.name : input.from,
    id: newId(),
    createdById: author.id,
    createdByName: author.name,
    createdAt: now,
    updatedAt: now,
    updatedById: author.id,
    updatedByName: author.name,
    ...(sample ? { sample: true } : {}),
  };
  await db.send(new PutCommand({ TableName: table(), Item: { ...keys.recipe(item.id), ...item } }));
  return item;
}

export async function saveRecipe(existing: RecipeItem, input: RecipeInput, editor: { id: string; name: string }): Promise<RecipeItem> {
  const item: RecipeItem = { ...existing, ...input, updatedAt: nowIso(), updatedById: editor.id, updatedByName: editor.name };
  await db.send(new PutCommand({ TableName: table(), Item: { ...keys.recipe(item.id), ...item } }));
  return item;
}

export async function deleteRecipe(id: string): Promise<void> {
  const children = await queryPartition<{ PK: string; SK: string }>(keys.recipePartition(id), '');
  for (const child of children) {
    await db.send(new DeleteCommand({ TableName: table(), Key: { PK: child.PK, SK: child.SK } }));
  }
  await db.send(new DeleteCommand({ TableName: table(), Key: keys.recipe(id) }));
}
