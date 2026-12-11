import { listActivity } from '../db/activity.js';
import { listMembers } from '../db/members.js';
import { sendEmail } from '../mail/send.js';
import { digestEmail } from '../mail/templates.js';
import { digestLines } from './lines.js';

export function previousMonth(now: Date): { month: string; name: string } {
  const first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  return { month: first.toISOString().slice(0, 7), name: first.toLocaleString('en-US', { month: 'long', timeZone: 'UTC' }) };
}

export const handler = async () => {
  const { month, name } = previousMonth(new Date());
  const activity = await listActivity(month);
  if (activity.length === 0) return;
  const members = await listMembers();
  for (const member of members.filter((m) => m.notifications.monthlyDigest && m.joinedAt !== null)) {
    const lines = digestLines(activity, member.id);
    if (lines.length > 0) await sendEmail(member.email, digestEmail(member, name, lines));
  }
};
