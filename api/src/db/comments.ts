import { DeleteCommand, GetCommand, PutCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import type { CommentInput, ReactionKind } from '@br/shared';
import { newId, nowIso } from '../crypto.js';
import { db, queryPartition, table } from './client.js';
import type { CommentItem } from './CommentItem.js';
import { keys } from './keys.js';
import type { ReactionItem } from './ReactionItem.js';

export const RECIPE_TARGET = 'recipe';

function strip<T>(item: Record<string, unknown>): T {
  const { PK: _pk, SK: _sk, ...rest } = item;
  return rest as T;
}

export async function listComments(recipeId: string): Promise<CommentItem[]> {
  const items = await queryPartition<Record<string, unknown>>(keys.recipePartition(recipeId), 'COMMENT#');
  return items.map((i) => strip<CommentItem>(i)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function listReactions(recipeId: string): Promise<ReactionItem[]> {
  const items = await queryPartition<Record<string, unknown>>(keys.recipePartition(recipeId), 'REACTION#');
  return items.map((i) => strip<ReactionItem>(i));
}

export async function getComment(recipeId: string, id: string): Promise<CommentItem | null> {
  const res = await db.send(new GetCommand({ TableName: table(), Key: keys.comment(recipeId, id) }));
  return res.Item === undefined ? null : strip<CommentItem>(res.Item);
}

export async function addComment(recipeId: string, input: CommentInput, author: { id: string; name: string }): Promise<CommentItem> {
  const item: CommentItem = {
    id: newId(),
    recipeId,
    kind: input.kind,
    text: input.text,
    photo: input.photo,
    parentId: input.parentId,
    authorId: author.id,
    authorName: author.name,
    createdAt: nowIso(),
  };
  await db.send(new PutCommand({ TableName: table(), Item: { ...keys.comment(recipeId, item.id), ...item } }));
  return item;
}

export async function editComment(comment: CommentItem, text: string): Promise<CommentItem> {
  const editedAt = nowIso();
  await db.send(new UpdateCommand({
    TableName: table(),
    Key: keys.comment(comment.recipeId, comment.id),
    UpdateExpression: 'SET #text = :text, editedAt = :editedAt',
    ConditionExpression: 'attribute_exists(PK)',
    ExpressionAttributeNames: { '#text': 'text' },
    ExpressionAttributeValues: { ':text': text, ':editedAt': editedAt },
  }));
  return { ...comment, text, editedAt };
}

export async function deleteComment(recipeId: string, id: string): Promise<void> {
  const all = await listComments(recipeId);
  const doomed = new Set([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const c of all) {
      if (c.parentId !== null && doomed.has(c.parentId) && !doomed.has(c.id)) {
        doomed.add(c.id);
        grew = true;
      }
    }
  }
  const reactions = await listReactions(recipeId);
  for (const r of reactions.filter((r) => doomed.has(r.target))) {
    await db.send(new DeleteCommand({ TableName: table(), Key: keys.reaction(recipeId, r.target, r.kind, r.memberId) }));
  }
  for (const commentId of doomed) {
    await db.send(new DeleteCommand({ TableName: table(), Key: keys.comment(recipeId, commentId) }));
  }
}

export async function setReaction(recipeId: string, target: string, kind: ReactionKind, member: { id: string; name: string }, on: boolean): Promise<void> {
  const key = keys.reaction(recipeId, target, kind, member.id);
  if (!on) {
    await db.send(new DeleteCommand({ TableName: table(), Key: key }));
    return;
  }
  const item: ReactionItem = { target, kind, memberId: member.id, memberName: member.name };
  await db.send(new PutCommand({ TableName: table(), Item: { ...key, ...item } }));
}
