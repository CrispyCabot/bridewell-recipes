import { listPushTokens, removePushToken } from '../db/pushTokens.js';
import type { MemberItem } from '../db/MemberItem.js';
import { sendEmail } from '../mail/send.js';
import { notificationEmail, type EmailKind } from '../mail/templates.js';
import { pushConfigured, sendPush } from '../push/fcm.js';

export async function deliver(member: MemberItem, kind: EmailKind, subject: string, lines: string[], recipeId: string): Promise<void> {
  if (member.notifications.phoneInsteadOfEmail && (await pushConfigured())) {
    const tokens = await listPushTokens(member.id);
    let sent = false;
    for (const t of tokens) {
      const result = await sendPush(t, { title: subject, body: lines[0] ?? '', path: `/recipes/${recipeId}` });
      if (result === 'stale') await removePushToken(member.id, t);
      if (result === 'sent') sent = true;
    }
    if (sent) return;
  }
  await sendEmail(member.email, notificationEmail(member, kind, subject, lines, recipeId));
}
