import type { ActivityItem } from '../db/ActivityItem.js';

const list = (names: string[]) =>
  names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1) ?? ''}`;

export function digestLines(activity: ActivityItem[], memberId: string): string[] {
  const others = activity.filter((a) => a.actorId !== memberId);
  const added = others.filter((a) => a.kind === 'recipe');
  const made = others.filter((a) => a.kind === 'made');
  const comments = others.filter((a) => a.kind === 'comment');
  const lines: string[] = [];
  if (added.length > 0) {
    lines.push(`New recipes: ${list(added.map((a) => `${a.recipeTitle} from ${a.actorName}`))}.`);
  }
  if (made.length > 0) {
    lines.push(`Cooked this month: ${list(made.map((a) => `${a.actorName} made ${a.recipeTitle}`))}.`);
  }
  if (comments.length > 0) {
    const titles = [...new Set(comments.map((a) => a.recipeTitle))];
    lines.push(`${comments.length === 1 ? 'There was 1 new comment' : `There were ${comments.length} new comments`}, on ${list(titles)}.`);
  }
  return lines;
}
