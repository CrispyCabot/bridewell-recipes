import type { NotificationSettings } from '@br/shared';
import type { MemberItem } from '../db/MemberItem.js';
import { env } from '../env.js';
import type { Email } from './Email.js';
import { renderEmail } from './render.js';

export type EmailKind = Exclude<keyof NotificationSettings, 'phoneInsteadOfEmail'>;

const KIND_LABELS: Record<EmailKind, string> = {
  myRecipes: 'Turn off emails about my recipes',
  replies: 'Turn off emails about replies to me',
  monthlyDigest: 'Turn off the monthly email',
  everything: 'Turn off emails about every new recipe and comment',
};

export function unsubscribeUrl(member: MemberItem, kind: EmailKind): string {
  const q = new URLSearchParams({ m: member.id, t: member.unsubscribeToken, kind });
  return `${env.webOrigin()}/unsubscribe?${q.toString()}`;
}

export const recipeUrl = (recipeId: string) => `${env.webOrigin()}/recipes/${recipeId}`;

export function inviteEmail(name: string, inviterName: string, url: string): Email {
  return renderEmail({
    subject: `${inviterName} invited you to the family recipe site`,
    heading: `Hi ${name}, come share recipes with the family`,
    paragraphs: [
      `${inviterName} made a place for all the ${env.familyName()} family recipes, and saved a spot for you.`,
      'Tap the button to come in. There is no password to remember. This link is just for you and works once.',
    ],
    button: { label: 'Open the family recipes', url },
    footer: null,
  });
}

export function codeEmail(code: string): Email {
  return renderEmail({
    subject: `Your sign-in code is ${code}`,
    heading: `Your code is ${code}`,
    paragraphs: ['Type this code on the sign-in screen. It works for 15 minutes.', 'If you did not ask for it, you can ignore this email.'],
    button: null,
    footer: null,
  });
}

export function notificationEmail(member: MemberItem, kind: EmailKind, subject: string, lines: string[], recipeId: string): Email {
  return renderEmail({
    subject,
    heading: subject,
    paragraphs: lines,
    button: { label: 'Open the recipe', url: recipeUrl(recipeId) },
    footer: { label: KIND_LABELS[kind], url: unsubscribeUrl(member, kind) },
  });
}

export function digestEmail(member: MemberItem, monthName: string, lines: string[]): Email {
  return renderEmail({
    subject: `What the family cooked up in ${monthName}`,
    heading: `New in ${monthName}`,
    paragraphs: lines,
    button: { label: 'Open the family recipes', url: env.webOrigin() },
    footer: { label: KIND_LABELS.monthlyDigest, url: unsubscribeUrl(member, 'monthlyDigest') },
  });
}
